import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { db, firebaseConfigError, isFirebaseConfigured } from '../lib/firebase';
import {
  generateInvitationId,
  buildInvitationLink,
  INVITATION_ID_REGEX,
} from '../lib/utils';
import {
  ensureDataReady,
  finalizeGuest,
  getData,
  mapGuest,
  mapRsvp,
  mapWish,
  resetCache,
} from './firestoreData';

/* ============================================================================
 * Firestore-backed guest storage.
 *
 * Collections (document ID = invitationId):
 *   guests/{invitationId} : name + guestName, guestId, invitationToken,
 *                           invitationUrl + invitationLink, phone, category,
 *                           rsvpStatus, createdAt, updatedAt, lastSharedAt,
 *                           lastSharedVia, shareHistory
 *   rsvps/{invitationId}  : guestId, invitationId, guestName, attendance
 *                           (confirmed|declined) + status (attending|
 *                           cannot_attend), guestCount + numberOfGuests,
 *                           message, submittedAt, createdAt, updatedAt
 *   wishes/{invitationId} : guestId, invitationId, guestName, wish + message
 *                           (same text), isApproved, createdAt
 *
 * Reads come from the real-time snapshot cache in firestoreData.js, so the
 * admin panel and invitation pages stay in sync across devices. Nothing is
 * stored in browser localStorage.
 * ========================================================================== */

export const GUEST_CATEGORIES = ['Family', 'Friend', 'VIP', 'Other'];
const PHONE_REGEX = /^[+\d][\d\s\-()]{5,19}$/;
const MAX_NAME_LENGTH = 80;
const MAX_TEXT_LENGTH = 1000;

const nowISO = () => new Date().toISOString();

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      firebaseConfigError ||
        'Firebase Firestore is not configured. Add your VITE_FIREBASE_* values to .env.local (and Vercel env vars) to enable the central database.'
    );
  }
  return db;
}

// Turn raw Firestore failures into clear, actionable messages (never a
// silent fallback to localStorage — guest data lives only in Firestore).
function wrapFirestoreError(err, action) {
  if (!err || typeof err.message !== 'string') return err;
  if (String(err.code || '').includes('/already-submitted')) return err;
  if (err.code === 'permission-denied') {
    return new Error(
      `${action} Firestore permission denied. For admin actions, sign in with the admin account; ` +
        'for guest RSVP/wish submissions, make sure the latest firestore.rules are published ' +
        '(Firebase Console → Firestore Database → Rules → Publish).'
    );
  }
  if (err.code === 'unavailable') {
    return new Error(`${action} Firestore is unavailable right now. Check your internet connection and try again.`);
  }
  return new Error(`${action} (${err.code || 'error'}: ${err.message})`);
}

function alreadySubmittedError(kind) {
  const err = new Error(kind === 'rsvp' ? 'RSVP already submitted.' : 'Wish already submitted.');
  err.code = kind === 'rsvp' ? 'rsvp/already-submitted' : 'wish/already-submitted';
  return err;
}

function validateName(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) throw new Error('Guest name is required.');
  if (trimmed.length > MAX_NAME_LENGTH) {
    throw new Error(`Name must be ${MAX_NAME_LENGTH} characters or fewer.`);
  }
  return trimmed;
}

function validatePhone(phone) {
  const trimmed = String(phone || '').trim();
  if (trimmed && !PHONE_REGEX.test(trimmed)) {
    throw new Error('Enter a valid phone number (digits, +, spaces).');
  }
  return trimmed;
}

function validateCategory(category) {
  return GUEST_CATEGORIES.includes(category) ? category : 'Other';
}

// Accept an invitation/guest object ({ guest, ...data }), an id string, or a
// guest object as the first argument so callers can use whichever is handy.
function resolveGuestTarget(first, second) {
  if (first && typeof first === 'object') {
    if (first.guest && (first.guest.id || first.guest.invitationId)) {
      return { guestId: first.guest.id || first.guest.invitationId, data: first };
    }
    if (first.id || first.invitationId) {
      return { guestId: first.id || first.invitationId, data: second || first };
    }
    return { guestId: '', data: second || first };
  }
  return { guestId: String(first || ''), data: second || {} };
}

function findGuest(id) {
  const key = String(id || '').trim();
  if (!key) return null;
  const { guests } = getData();
  return guests.find((g) => g.id === key || g.invitationId === key) || null;
}

function findRsvpByInvitation(invitationId) {
  const key = String(invitationId || '').trim();
  return getData().rsvps.find((r) => r.invitationId === key) || null;
}

function findWishByInvitation(invitationId) {
  const key = String(invitationId || '').trim();
  return getData().wishes.find((w) => w.invitationId === key) || null;
}

/* ------------------------------- Guests ---------------------------------- */

export function getGuests() {
  return getData().guests.slice().sort((a, b) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    return timeB - timeA;
  });
}

export async function getGuestByInvitationId(invitationId) {
  const key = String(invitationId || '').trim();
  if (!key || !INVITATION_ID_REGEX.test(key)) return null;
  requireDb();
  let snap;
  try {
    snap = await getDoc(doc(db, 'guests', key));
  } catch (err) {
    throw wrapFirestoreError(err, 'Could not load this invitation.');
  }
  if (!snap.exists()) return null;
  const cached = findGuest(key);
  if (cached) return cached;
  const rsvpSnap = await getDoc(doc(db, 'rsvps', key)).catch(() => null);
  const wishSnap = await getDoc(doc(db, 'wishes', key)).catch(() => null);
  const guest = mapGuest(key, snap.data());
  return finalizeGuest(
    guest,
    rsvpSnap && rsvpSnap.exists() ? mapRsvp(key, rsvpSnap.data()) : null,
    wishSnap && wishSnap.exists() ? mapWish(key, wishSnap.data()) : null
  );
}

export async function addGuest(input, maybePhone) {
  requireDb();
  const data = typeof input === 'string' ? { name: input, phone: maybePhone } : input || {};
  const name = validateName(data.name);
  const phone = validatePhone(data.phone);
  const category = validateCategory(data.category);

  await ensureDataReady();
  let invitationId = '';
  for (let attempt = 0; attempt < 10 && !invitationId; attempt += 1) {
    const candidate = generateInvitationId();
    if (!findGuest(candidate)) invitationId = candidate;
  }
  if (!invitationId) {
    throw new Error('Could not generate a unique invitation ID. Please try again.');
  }

  const timestamp = nowISO();
  const invitationUrl = buildInvitationLink(invitationId);
  const docData = {
    invitationId,
    id: invitationId,
    invitationToken: invitationId,
    invitationUrl,
    invitationLink: invitationUrl,
    guestId: invitationId,
    name,
    guestName: name,
    phone,
    category,
    rsvpStatus: 'pending',
    // Server timestamps: firestore.rules requires createdAt/updatedAt to equal
    // the request time on create, so a client clock cannot backdate a record.
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastSharedAt: null,
    lastSharedVia: null,
    shareHistory: [],
  };
  try {
    await setDoc(doc(db, 'guests', invitationId), docData);
  } catch (err) {
    throw wrapFirestoreError(err, 'Could not create the guest.');
  }

  const guest = mapGuest(invitationId, { ...docData, createdAt: timestamp, updatedAt: timestamp });
  getData().guests.push(guest);
  getData().guests.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  return guest;
}

export async function updateGuest(id, patch = {}) {
  requireDb();
  const guest = findGuest(id);
  if (!guest) throw new Error('Guest not found.');
  const updates = {};
  if (patch && patch.name !== undefined) {
    const name = validateName(patch.name);
    updates.name = name;
    updates.guestName = name;
  }
  if (patch && patch.phone !== undefined) updates.phone = validatePhone(patch.phone);
  if (patch && patch.category !== undefined) updates.category = validateCategory(patch.category);
  if (Object.keys(updates).length === 0) return guest;
  const updatedAt = nowISO();
  try {
    await updateDoc(doc(db, 'guests', guest.invitationId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw wrapFirestoreError(err, 'Could not update the guest.');
  }
  Object.assign(guest, updates, { updatedAt });
  return guest;
}

export async function deleteGuest(id) {
  requireDb();
  await ensureDataReady();
  const guest = findGuest(id);
  if (!guest) throw new Error('Guest not found.');
  const invitationId = guest.invitationId;
  await deleteDoc(doc(db, 'guests', invitationId));
  await deleteDoc(doc(db, 'rsvps', invitationId)).catch(() => {});
  await deleteDoc(doc(db, 'wishes', invitationId)).catch(() => {});
  const { guests, rsvps, wishes } = getData();
  const guestIndex = guests.findIndex((g) => g.invitationId === invitationId);
  if (guestIndex !== -1) guests.splice(guestIndex, 1);
  const rsvpIndex = rsvps.findIndex((r) => r.invitationId === invitationId);
  if (rsvpIndex !== -1) rsvps.splice(rsvpIndex, 1);
  const wishIndex = wishes.findIndex((w) => w.invitationId === invitationId);
  if (wishIndex !== -1) wishes.splice(wishIndex, 1);
  return true;
}

export async function clearAllGuests() {
  requireDb();
  await ensureDataReady();
  const firestoreDb = requireDb();
  const guestsSnap = await getDocs(query(collection(firestoreDb, 'guests')));
  const rsvpsSnap = await getDocs(query(collection(firestoreDb, 'rsvps')));
  const wishesSnap = await getDocs(query(collection(firestoreDb, 'wishes')));
  const ids = new Set();
  [...guestsSnap.docs, ...rsvpsSnap.docs, ...wishesSnap.docs].forEach((d) => ids.add(d.id));
  for (const id of ids) {
    await deleteDoc(doc(firestoreDb, 'guests', id)).catch(() => {});
    await deleteDoc(doc(firestoreDb, 'rsvps', id)).catch(() => {});
    await deleteDoc(doc(firestoreDb, 'wishes', id)).catch(() => {});
  }
  resetCache();
  return true;
}

/* --------------------------- RSVP and wishes ------------------------------ */

// Returns the guest record from the real-time cache, falling back to a direct
// Firestore read (a guest's device is not signed in as admin, so its cache may
// be empty). Returns null when the invitation does not exist.
async function getGuestRecord(invitationId) {
  const cached = findGuest(invitationId);
  if (cached) return cached;
  requireDb();
  const snap = await getDoc(doc(db, 'guests', invitationId));
  if (!snap.exists()) return null;
  return mapGuest(invitationId, snap.data());
}

async function rsvpExists(invitationId) {
  if (findRsvpByInvitation(invitationId)) return true;
  const snap = await getDoc(doc(db, 'rsvps', invitationId));
  return snap.exists();
}

async function wishExists(invitationId) {
  if (findWishByInvitation(invitationId)) return true;
  const snap = await getDoc(doc(db, 'wishes', invitationId));
  return snap.exists();
}

export async function saveRSVP(first, second) {
  const { guestId, data } = resolveGuestTarget(first, second);
  const attendance =
    data.attendance === 'declined' || data.attendance === 'cannot_attend'
      ? 'declined'
      : data.attendance === 'confirmed' || data.attendance === 'attending'
        ? 'confirmed'
        : null;
  if (!attendance) throw new Error('Please choose whether you can attend.');
  const invitationId = String(guestId || '').trim();
  if (!invitationId) throw new Error('Guest not found.');
  requireDb();
  const guestRecord = await getGuestRecord(invitationId);
  if (!guestRecord) {
    throw new Error('Guest not found.');
  }
  const guestName = String(
    data.guestName || guestRecord.guestName || guestRecord.name || ''
  ).trim().slice(0, MAX_NAME_LENGTH);
  // Duplicate guard: check Firestore directly (the admin list cache is
  // empty on a guest's device). Rules also reject a second create.
  let already;
  try {
    already = await rsvpExists(invitationId);
  } catch (err) {
    throw wrapFirestoreError(err, 'Could not check your previous response.');
  }
  if (already) throw alreadySubmittedError('rsvp');

  const guestCount =
    attendance === 'confirmed'
      ? Math.max(1, Math.min(10, Number(data.guestCount ?? data.numberOfGuests) || 1))
      : 0;
  const rsvpData = {
    guestId: invitationId,
    invitationId,
    guestName,
    attendance,
    // Schema alias: attending == confirmed, cannot_attend == declined.
    status: attendance === 'confirmed' ? 'attending' : 'cannot_attend',
    guestCount,
    numberOfGuests: guestCount,
    message: String(data.message || '').trim().slice(0, MAX_TEXT_LENGTH),
    giftAmount: Number(data.giftAmount) || 0,
    giftCurrency: data.giftCurrency === 'KHR' ? 'KHR' : (data.giftCurrency === 'USD' ? 'USD' : ''),
    // Optional wedding photo, uploaded to Firebase Storage under
    // `wedding-gallery/` by the RSVP photo flow. When absent (no photo
    // selected) the RSVP still saves exactly as before. The client cannot set
    // `photoUrl`/`photoPath` for an RSVP it did not upload: firestore.rules
    // only allows them for the same anonymous uid that owns the file.
    photoUrl: String(data.photoUrl || ''),
    photoPath: String(data.photoPath || ''),
    photoFileName: String(data.photoFileName || ''),
    photoContentType: String(data.photoContentType || ''),
    photoSize: Number(data.photoSize) || 0,
    submittedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  // One atomic write: the RSVP document and the guest's rsvpStatus can
  // never diverge (a failed second write would block any retry).
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'rsvps', invitationId), rsvpData);
    batch.update(doc(db, 'guests', invitationId), {
      rsvpStatus: attendance,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    if (err && err.code === 'permission-denied') {
      // Lost a race with a duplicate submission, or rules are not published.
      let existsNow = false;
      try {
        existsNow = await rsvpExists(invitationId);
      } catch {
        /* fall through to the generic wrapped error */
      }
      if (existsNow) throw alreadySubmittedError('rsvp');
    }
    throw wrapFirestoreError(err, 'Could not send your RSVP response.');
  }

  const now = nowISO();
  const rsvp = mapRsvp(invitationId, {
    ...rsvpData,
    submittedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  getData().rsvps.unshift(rsvp);
  const guest = findGuest(invitationId);
  if (guest) {
    guest.rsvpStatus = attendance;
    guest.rsvp = {
      attendance: rsvp.attendance,
      guestCount: rsvp.guestCount,
      message: rsvp.message,
      submittedAt: rsvp.submittedAt,
    };
    guest.updatedAt = nowISO();
  }
  return guest || (await getGuestByInvitationId(invitationId));
}

export async function saveWish(first, second) {
  const { guestId, data } = resolveGuestTarget(first, second);
  const text = String(
    typeof data === 'string' ? data : data.wish || data.text || ''
  ).trim().slice(0, MAX_TEXT_LENGTH);
  if (!text) throw new Error('Please write a wish before sending.');
  const invitationId = String(guestId || '').trim();
  if (!invitationId) throw new Error('Guest not found.');
  requireDb();
  const guestRecord = await getGuestRecord(invitationId);
  if (!guestRecord) {
    throw new Error('Guest not found.');
  }
  let alreadyWish;
  try {
    alreadyWish = await wishExists(invitationId);
  } catch (err) {
    throw wrapFirestoreError(err, 'Could not check your previous wish.');
  }
  if (alreadyWish) throw alreadySubmittedError('wish');

  const wishData = {
    guestId: invitationId,
    invitationId,
    guestName: String(guestRecord.guestName || guestRecord.name || '').trim().slice(0, MAX_NAME_LENGTH),
    wish: text,
    // Schema alias: `message` carries the same text as `wish`.
    message: text,
    isApproved: false,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'wishes', invitationId), wishData);
  } catch (err) {
    if (err && err.code === 'permission-denied') {
      let existsNow = false;
      try {
        existsNow = await wishExists(invitationId);
      } catch {
        /* fall through to the generic wrapped error */
      }
      if (existsNow) throw alreadySubmittedError('wish');
    }
    throw wrapFirestoreError(err, 'Could not send your wish.');
  }

  const wish = mapWish(invitationId, { ...wishData, createdAt: nowISO() });
  getData().wishes.unshift(wish);
  const guest = findGuest(invitationId);
  if (guest) {
    guest.wish = wish.wish;
    guest.wishSubmittedAt = wish.createdAt;
    guest.wishIsApproved = false;
  }
  return guest || (await getGuestByInvitationId(invitationId));
}

// Latest RSVP/wish per guest, shaped like the lists the admin pages render.
export function getRsvps() {
  return getData().rsvps.slice().sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
}

export async function deleteRsvp(id) {
  requireDb();
  const key = String(id || '').trim();
  const rsvp = getData().rsvps.find((r) => r.id === key || r.invitationId === key);
  const invitationId = rsvp ? rsvp.invitationId : key;
  if (!invitationId) throw new Error('RSVP not found.');
  await deleteDoc(doc(db, 'rsvps', invitationId));
  const rows = getData().rsvps;
  const rowsIndex = rows.findIndex((r) => r.invitationId === invitationId);
  if (rowsIndex !== -1) rows.splice(rowsIndex, 1);
  const guest = findGuest(invitationId);
  if (guest) {
    guest.rsvp = null;
    guest.rsvpStatus = 'pending';
    await updateDoc(doc(db, 'guests', invitationId), {
      rsvpStatus: 'pending',
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }
  return true;
}

export async function setRsvpStatus(id, status) {
  requireDb();
  const guest = findGuest(id);
  if (!guest) throw new Error('Guest not found.');
  const invitationId = guest.invitationId;
  if (status === 'pending') {
    await deleteDoc(doc(db, 'rsvps', invitationId)).catch(() => {});
    const rows = getData().rsvps;
    const rowsIndex = rows.findIndex((r) => r.invitationId === invitationId);
    if (rowsIndex !== -1) rows.splice(rowsIndex, 1);
    await updateDoc(doc(db, 'guests', invitationId), {
      rsvpStatus: 'pending',
      updatedAt: serverTimestamp(),
    });
    guest.rsvp = null;
    guest.rsvpStatus = 'pending';
  } else if (status === 'confirmed' || status === 'declined') {
    const guestCount = status === 'confirmed' ? Math.max(1, guest.rsvp?.guestCount || 1) : 0;
    const batch = writeBatch(db);
    batch.update(doc(db, 'guests', invitationId), {
      rsvpStatus: status,
      updatedAt: serverTimestamp(),
    });
    const rsvp = findRsvpByInvitation(invitationId);
    if (rsvp) {
      batch.update(doc(db, 'rsvps', invitationId), {
        attendance: status,
        status: status === 'confirmed' ? 'attending' : 'cannot_attend',
        guestCount,
        numberOfGuests: guestCount,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    guest.rsvpStatus = status;
    if (rsvp) {
      rsvp.attendance = status;
      rsvp.status = status === 'confirmed' ? 'attending' : 'cannot_attend';
      rsvp.guestCount = guestCount;
      rsvp.numberOfGuests = guestCount;
      rsvp.response = status === 'confirmed' ? 'attending' : 'cannot_attend';
      if (guest.rsvp) {
        guest.rsvp.attendance = status;
        guest.rsvp.guestCount = guestCount;
      }
    }
  }
  guest.updatedAt = nowISO();
  return guest;
}

export function getWishes() {
  return getData().wishes.slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

export async function setWishApproved(id, isApproved) {
  requireDb();
  const key = String(id || '').trim();
  const wish = getData().wishes.find((w) => w.id === key || w.invitationId === key);
  if (!wish) throw new Error('Wish not found.');
  await updateDoc(doc(db, 'wishes', wish.invitationId), { isApproved: Boolean(isApproved) });
  wish.isApproved = Boolean(isApproved);
  return wish;
}

export async function deleteWish(id) {
  requireDb();
  const key = String(id || '').trim();
  const wish = getData().wishes.find((w) => w.id === key || w.invitationId === key);
  if (!wish) throw new Error('Wish not found.');
  await deleteDoc(doc(db, 'wishes', wish.invitationId));
  const rows = getData().wishes;
  const rowsIndex = rows.findIndex((w) => w.invitationId === wish.invitationId);
  if (rowsIndex !== -1) rows.splice(rowsIndex, 1);
  const guest = findGuest(wish.invitationId);
  if (guest) {
    guest.wish = '';
    guest.wishSubmittedAt = null;
    guest.wishIsApproved = false;
  }
  return true;
}

/* ------------------------------ Sharing ----------------------------------- */

export async function recordShare(id, via) {
  requireDb();
  const guest = findGuest(id);
  if (!guest) throw new Error('Guest not found.');
  const channel = String(via || 'copy').trim() || 'copy';
  const at = nowISO();
  const shareHistory = [...(guest.shareHistory || []), { via: channel, at }];
  await updateDoc(doc(db, 'guests', guest.invitationId), {
    lastSharedAt: at,
    lastSharedVia: channel,
    shareHistory,
    updatedAt: serverTimestamp(),
  });
  guest.lastSharedAt = at;
  guest.lastSharedVia = channel;
  guest.shareHistory = shareHistory;
  guest.updatedAt = at;
  return guest;
}

export function getInvitationLink(guestOrId) {
  const id = typeof guestOrId === 'string'
    ? guestOrId
    : guestOrId?.invitationId || guestOrId?.id || '';
  return id ? buildInvitationLink(id) : '';
}

/* --------------------- Service objects used by the UI --------------------- */

export const GuestService = {
  async list() { await ensureDataReady(); return getGuests(); },
  async getByInvitationId(invitationId) { return getGuestByInvitationId(invitationId); },
  async create(values) { return addGuest(values); },
  async update(id, values) { return updateGuest(id, values); },
  async remove(id) { return deleteGuest(id); },
  async markShared(id, channel) { return recordShare(id, channel); },
  async setRsvpStatus(id, status) { return setRsvpStatus(id, status); },
};

export const RsvpService = {
  async list() { await ensureDataReady(); return getRsvps(); },
  async submit({ guest, attendance, guestCount, numberOfGuests, message, photo, giftAmount, giftCurrency }) {
    return saveRSVP(guest?.id || guest?.invitationId, {
      attendance,
      guestCount,
      numberOfGuests,
      message,
      giftAmount,
      giftCurrency,
      guestName: guest?.guestName || guest?.name,
      photoUrl: photo?.imageUrl || '',
      photoPath: photo?.storagePath || '',
      photoFileName: photo?.fileName || '',
      photoContentType: photo?.contentType || '',
      photoSize: photo?.size || 0,
    });
  },
  async remove(id) { return deleteRsvp(id); },
};

export const WishService = {
  async list() { await ensureDataReady(); return getWishes(); },
  async submit({ guest, wish }) {
    return saveWish(guest?.id || guest?.invitationId, wish);
  },
  async setApproved(id, isApproved) { return setWishApproved(id, isApproved); },
  async remove(id) { return deleteWish(id); },
};
