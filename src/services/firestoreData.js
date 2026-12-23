import { collection, onSnapshot, query } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useSyncExternalStore } from 'react';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { buildInvitationLink } from '../lib/utils';
import { WEDDING_GIFTS_COLLECTION, mapGift } from './weddingGifts';

// Real-time snapshot cache for the Firestore collections used by the app:
//   guests/{invitationId}, rsvps/{invitationId}, wishes/{invitationId},
//   weddingGifts/{giftId}
// The cache is updated by onSnapshot listeners, so every open client
// (admin dashboard, invitation pages) sees the same data without polling.

// How the requested data schema maps onto the stored documents:
//   - guests/{invitationId}: stored legacy field `name` plus the spec aliases
//     `guestId`, `guestName`, `invitationToken`, `invitationUrl`, `invitationLink`.
//   - rsvps/{invitationId}: stored canonical `attendance` (confirmed|declined)
//     and `guestCount`, plus spec aliases `status` + `numberOfGuests`,
//     `guestName`, `createdAt`, `updatedAt` (attending == confirmed,
//     cannot_attend == declined).
//   - wishes/{invitationId}: `wish` and `message` carry the same text.
//   - weddingGifts/{giftId}: guestId, guestName, phone, amount, currency,
//     message, attendanceType, paymentStatus, receiptImageUrl, createdAt, updatedAt.
//   - weddingSettings/{weddingInfo|abaKhqr|giftSettings|websiteConfig}: mirrors
//     of settings/site (see siteConfig.js).

function toISO(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : value;
  }
  if (typeof value.toDate === 'function') {
    try {
      return value.toDate().toISOString();
    } catch {
      return null;
    }
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  return null;
}

export function mapGuest(id, data = {}) {
  const name = String(data.name ?? data.guestName ?? '').trim();
  const invitationId = id;
  const invitationUrl =
    data.invitationLink || data.invitationUrl || buildInvitationLink(invitationId);
  return {
    id,
    // Spec aliases (also stored on the document where possible).
    guestId: id,
    guestName: name,
    invitationToken: data.invitationToken || invitationId,
    invitationUrl,
    // Existing fields used throughout the UI.
    invitationId,
    name,
    phone: String(data.phone || '').trim(),
    category: data.category || 'Other',
    createdAt: toISO(data.createdAt),
    updatedAt: toISO(data.updatedAt) || toISO(data.createdAt),
    rsvpStatus: data.rsvpStatus || 'pending',
    lastSharedAt: toISO(data.lastSharedAt),
    lastSharedVia: data.lastSharedVia || null,
    shareHistory: Array.isArray(data.shareHistory) ? data.shareHistory : [],
    rsvp: null,
    wish: '',
    wishSubmittedAt: null,
    wishIsApproved: false,
    invitationLink: invitationUrl,
  };
}

export function mapRsvp(id, data = {}) {
  const rawAttendance = data.attendance ?? data.status;
  const attendance =
    rawAttendance === 'declined' || rawAttendance === 'cannot_attend'
      ? 'declined'
      : 'confirmed';
  const rawCount = data.guestCount ?? data.numberOfGuests;
  const guestCount = Math.max(0, Math.min(10, Number(rawCount) || 0));
  const submittedAt = toISO(data.submittedAt) || toISO(data.createdAt);
  return {
    id,
    guestId: data.guestId || data.invitationId || id,
    invitationId: data.invitationId || id,
    guestName: String(data.guestName || '').trim(),
    attendance,
    // Spec alias: attending == confirmed, cannot_attend == declined.
    status: attendance === 'confirmed' ? 'attending' : 'cannot_attend',
    response: attendance === 'confirmed' ? 'attending' : 'cannot_attend',
    guestCount,
    numberOfGuests: guestCount,
    message: String(data.message || '').slice(0, 1000),
    giftAmount: Number(data.giftAmount) || 0,
    giftCurrency: data.giftCurrency === 'KHR' ? 'KHR' : (data.giftCurrency === 'USD' ? 'USD' : ''),
    submittedAt,
    createdAt: toISO(data.createdAt) || submittedAt,
    updatedAt: toISO(data.updatedAt) || toISO(data.dataUpdatedAt) || submittedAt,
  };
}

export function mapWish(id, data = {}) {
  return {
    id,
    guestId: data.guestId || data.invitationId || id,
    invitationId: data.invitationId || id,
    guestName: String(data.guestName || '').trim(),
    wish: String(data.wish ?? data.message ?? '').slice(0, 1000),
    isApproved: Boolean(data.isApproved),
    createdAt: toISO(data.createdAt),
  };
}

// Raw records, replaced on every snapshot.
let rawGuests = [];
let rawRsvps = [];
let rawWishes = [];
let rawGifts = [];

// Snapshot arrival flags per collection (used by the realtime hooks).
let received = { guests: false, rsvps: false, wishes: false, gifts: false };

// Derived cache consumed by the service layer and UI hooks.
let dataError = null;
let cache = {
  guests: [],
  rsvps: [],
  wishes: [],
  gifts: [],
  received: { ...received },
  error: null,
};

const listeners = new Set();
let unsubscribes = [];
let readyResolve;
let readyReject;
let readyPromise;
let ready = false;

function resetReady() {
  ready = false;
  dataError = null;
  cache = { ...cache, error: null, received: { ...received } };
  readyPromise = new Promise((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  // Prevents an unhandled rejection when nobody is awaiting readiness;
  // callers that do `await ensureDataReady()` still receive the rejection.
  readyPromise.catch(() => {});
}
resetReady();

function markReady() {
  if (!ready) {
    ready = true;
    readyResolve();
  }
}

export function toDataLoadError(err) {
  const code = err && err.code ? String(err.code) : '';
  if (code === 'permission-denied') {
    return new Error(
      'Firestore denied loading the guest data. Sign in with the admin account and make sure ' +
        'the latest firestore.rules are published in the Firebase Console (Firestore Database → Rules → Publish).'
    );
  }
  if (code === 'unavailable') {
    return new Error('Firestore is unavailable right now. Check your internet connection and try again.');
  }
  return new Error(
    `Could not load guest data from Firestore${code ? ` (${code})` : ''}: ${(err && err.message) || 'unknown error'}. Please try again.`
  );
}

function handleSnapshotError(err) {
  console.warn('Firestore snapshot error:', err);
  dataError = toDataLoadError(err);
  cache = { ...cache, error: dataError, received: { ...received } };
  emit();
  if (!ready) readyReject(dataError);
}

function stopListeners() {
  unsubscribes.forEach((unsubscribe) => {
    try {
      unsubscribe();
    } catch {
      /* already stopped */
    }
  });
  unsubscribes = [];
}

function clearCache() {
  rawGuests = [];
  rawRsvps = [];
  rawWishes = [];
  rawGifts = [];
  received = { guests: false, rsvps: false, wishes: false, gifts: false };
  cache = {
    guests: [],
    rsvps: [],
    wishes: [],
    gifts: [],
    received: { ...received },
    error: dataError,
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

function byDateDesc(a, b, key) {
  return new Date(b[key] || 0) - new Date(a[key] || 0);
}

export function finalizeGuest(guest, rsvp, wish) {
  if (rsvp) {
    guest.rsvp = {
      attendance: rsvp.attendance,
      guestCount: rsvp.guestCount,
      message: rsvp.message,
      submittedAt: rsvp.submittedAt,
    };
  }
  if (wish) {
    guest.wish = wish.wish;
    guest.wishSubmittedAt = wish.createdAt;
    guest.wishIsApproved = Boolean(wish.isApproved);
  }
  return guest;
}

function buildCache() {
  const rsvpByInvitation = new Map();
  rawRsvps.forEach((r) => rsvpByInvitation.set(r.invitationId, r));
  const wishByInvitation = new Map();
  rawWishes.forEach((w) => wishByInvitation.set(w.invitationId, w));

  const guests = rawGuests
    .map((g) => finalizeGuest(
      mapGuest(g.id, g.data),
      rsvpByInvitation.get(g.invitationId),
      wishByInvitation.get(g.invitationId)
    ))
    .sort((a, b) => byDateDesc(a, b, 'createdAt'));

  const rsvps = rawRsvps.slice().sort((a, b) => byDateDesc(a, b, 'submittedAt'));
  const wishes = rawWishes.slice().sort((a, b) => byDateDesc(a, b, 'createdAt'));
  const gifts = rawGifts.slice().sort((a, b) => byDateDesc(a, b, 'createdAt'));

  return {
    guests,
    rsvps,
    wishes,
    gifts,
    received: { ...received },
    error: dataError,
  };
}

function setRawAndEmit() {
  cache = buildCache();
  emit();
  markReady();
}

function start() {
  if (!isFirebaseConfigured || !db || unsubscribes.length > 0) return;

  unsubscribes = [
    onSnapshot(query(collection(db, 'guests')), (snap) => {
      rawGuests = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
      received.guests = true;
      setRawAndEmit();
    }, handleSnapshotError),
    onSnapshot(query(collection(db, 'rsvps')), (snap) => {
      rawRsvps = snap.docs.map((d) => mapRsvp(d.id, d.data()));
      received.rsvps = true;
      setRawAndEmit();
    }, handleSnapshotError),
    onSnapshot(query(collection(db, 'wishes')), (snap) => {
      rawWishes = snap.docs.map((d) => mapWish(d.id, d.data()));
      received.wishes = true;
      setRawAndEmit();
    }, handleSnapshotError),
    onSnapshot(query(collection(db, WEDDING_GIFTS_COLLECTION)), (snap) => {
      rawGifts = snap.docs.map((d) => mapGift(d.id, d.data()));
      received.gifts = true;
      setRawAndEmit();
    }, handleSnapshotError),
  ];
}

// A snapshot listener started while signed out is terminated by Firestore
// with permission-denied, so restart all listeners (and drop the cached
// admin data) whenever the signed-in user changes.
let authWatchStarted = false;
let lastAuthUid; // undefined = not reported yet
function watchAuth() {
  if (authWatchStarted || !auth || !isFirebaseConfigured) return;
  authWatchStarted = true;
  onAuthStateChanged(auth, (user) => {
    const uid = user ? user.uid : null;
    if (uid === lastAuthUid) return;
    lastAuthUid = uid;
    stopListeners();
    clearCache();
    resetReady();
    emit();
    if (listeners.size > 0) start();
  });
}

// Resolve once the first snapshot of any collection has been processed
// (or immediately when Firestore is not configured). Rejects with a clear
// message when loading fails instead of silently resolving with no data.
export function ensureDataReady() {
  if (!isFirebaseConfigured || !db) return Promise.resolve();
  watchAuth();
  start();
  if (ready) return Promise.resolve();
  if (dataError) return Promise.reject(dataError);
  const timeout = new Promise((_, reject) => {
    setTimeout(() => {
      reject(
        new Error(
          'Timed out loading guest data from Firestore. Check your internet connection and that ' +
            'firestore.rules are published, then try again.'
        )
      );
    }, 20000);
  });
  return Promise.race([readyPromise, timeout]);
}

export function getData() {
  return cache;
}

// Drop all cached data (used after clearing the Firestore collections).
// Live listeners stay attached and repopulate from the server snapshots.
export function resetCache() {
  clearCache();
  emit();
}

// Force a clean subscription restart (used by the "Retry" buttons in the UI).
export async function refreshData() {
  if (!isFirebaseConfigured || !db) return;
  watchAuth();
  stopListeners();
  clearCache();
  resetReady();
  emit();
  start();
  return ensureDataReady();
}

export function subscribe(listener) {
  listeners.add(listener);
  listener(getData());
  watchAuth();
  start();
  return () => {
    listeners.delete(listener);
  };
}

// React hook: live guest/rsvp/wish/gift data from Firestore (real-time).
export function useWeddingData() {
  return useSyncExternalStore(subscribe, getData);
}
