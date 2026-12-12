import {
  generateInvitationId,
  buildInvitationLink,
  INVITATION_ID_REGEX,
} from '../lib/utils';

/* ============================================================================
 * Local guest storage (browser localStorage only — no backend or external database).
 *
 * One guest record per invited person:
 * {
 *   id: "abc123456789",               // invitationId (also used as its own id)
 *   invitationId: "abc123456789",
 *   name: "Sok Dara",
 *   phone: "",
 *   createdAt: "2026-12-11T...",
 *   updatedAt: "2026-12-11T...",
 *   invitationLink: "https://.../invitation/abc123456789",
 *   rsvp: null | { attendance, guestCount, message, submittedAt },
 *   rsvpStatus: "pending" | "confirmed" | "declined",
 *   wish: "",
 *   wishSubmittedAt: null,
 *   wishIsApproved: false,
 *   lastSharedAt: null,
 *   lastSharedVia: null,
 *   shareHistory: [{ via, at }]
 * }
 * ========================================================================== */

export const GUESTS_STORAGE_KEY = 'khmer_wedding_guests';
const LEGACY_RSVPS_KEY = 'khmer_wedding_rsvps';
const LEGACY_WISHES_KEY = 'khmer_wedding_wishes';

const PHONE_REGEX = /^[+\d][\d\s\-()]{5,19}$/;
export const GUEST_CATEGORIES = ['Family', 'Friend', 'VIP', 'Other'];
const MAX_NAME_LENGTH = 80;
const MAX_TEXT_LENGTH = 1000;

const nowISO = () => new Date().toISOString();

const toISO = (value) => {
  if (!value) return null;
  if (typeof value === 'number') return new Date(value).toISOString();
  if (value instanceof Date) return value.toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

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

function withLink(guest) {
  if (!guest) return guest;
  return { ...guest, invitationLink: buildInvitationLink(guest.invitationId || guest.id) };
}

// Turn any stored shape (older demo shape) into the record above.
function normalizeGuest(raw = {}, fallbackId = '') {
  const invitationId = raw.invitationId || raw.id || fallbackId || '';
  const rsvp = raw.rsvp && typeof raw.rsvp === 'object'
    ? {
        attendance: raw.rsvp.attendance === 'declined' ? 'declined' : 'confirmed',
        guestCount: Math.max(0, Math.min(10, Number(raw.rsvp.guestCount) || 0)),
        message: String(raw.rsvp.message || '').slice(0, MAX_TEXT_LENGTH),
        submittedAt: toISO(raw.rsvp.submittedAt),
      }
    : null;
  const lastSharedAt = toISO(raw.lastSharedAt);
  const shareHistory = Array.isArray(raw.shareHistory)
    ? raw.shareHistory
    : lastSharedAt
      ? [{ via: raw.lastSharedVia || 'copy', at: lastSharedAt }]
      : [];

  return {
    id: invitationId,
    invitationId,
    name: String(raw.name || '').trim(),
    phone: String(raw.phone || '').trim(),
    category: GUEST_CATEGORIES.includes(raw.category) ? raw.category : 'Other',
    createdAt: toISO(raw.createdAt) || nowISO(),
    updatedAt: toISO(raw.updatedAt) || toISO(raw.createdAt) || nowISO(),
    invitationLink: raw.invitationLink || '',
    rsvp,
    rsvpStatus: rsvp ? rsvp.attendance : raw.rsvpStatus || 'pending',
    wish: typeof raw.wish === 'string' ? raw.wish : '',
    wishSubmittedAt: toISO(raw.wishSubmittedAt),
    wishIsApproved: Boolean(raw.wishIsApproved ?? raw.isApproved),
    lastSharedAt,
    lastSharedVia: raw.lastSharedVia || null,
    shareHistory,
  };
}

// Older demo builds stored guests as an id-keyed object with RSVPs/wishes in
// separate keys. Convert that once, in place, to the array shape above.
function migrateLegacy(rawMap) {
  const readLegacy = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || '{}');
    } catch {
      return {};
    }
  };
  const legacyRsvps = Object.values(readLegacy(LEGACY_RSVPS_KEY));
  const legacyWishes = Object.values(readLegacy(LEGACY_WISHES_KEY));
  const newestFirst = (a, b) => new Date(b.submittedAt || b.createdAt || 0) - new Date(a.submittedAt || a.createdAt || 0);

  return Object.entries(rawMap).map(([key, value]) => {
    const guest = normalizeGuest(value || {}, key);
    if (!guest.rsvp) {
      const rsvp = legacyRsvps
        .filter((r) => (r.invitationId || r.guestId) === guest.invitationId)
        .sort(newestFirst)[0];
      if (rsvp) guest.rsvp = normalizeGuest({ rsvp }).rsvp;
    }
    if (!guest.wish) {
      const wish = legacyWishes
        .filter((w) => (w.invitationId || w.guestId) === guest.invitationId)
        .sort(newestFirst)[0];
      if (wish) {
        guest.wish = String(wish.wish || '');
        guest.wishSubmittedAt = toISO(wish.createdAt);
        guest.wishIsApproved = Boolean(wish.isApproved);
      }
    }
    guest.rsvpStatus = guest.rsvp ? guest.rsvp.attendance : 'pending';
    return guest;
  });
}

function readGuests() {
  let parsed = null;
  try {
    parsed = JSON.parse(localStorage.getItem(GUESTS_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
  if (Array.isArray(parsed)) {
    return parsed.map((g) => normalizeGuest(g)).filter((g) => g.invitationId);
  }
  if (parsed && typeof parsed === 'object') {
    const migrated = migrateLegacy(parsed);
    try {
      localStorage.setItem(GUESTS_STORAGE_KEY, JSON.stringify(migrated));
      localStorage.removeItem(LEGACY_RSVPS_KEY);
      localStorage.removeItem(LEGACY_WISHES_KEY);
    } catch {
      /* storage unavailable — migrated data is still returned for this session */
    }
    return migrated;
  }
  return [];
}

function writeGuests(guests) {
  try {
    const rows = guests.map((g) => {
      try {
        return { ...g, invitationLink: buildInvitationLink(g.invitationId || g.id) };
      } catch {
        return g;
      }
    });
    localStorage.setItem(GUESTS_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    throw new Error('Could not save data — browser storage is unavailable or full.');
  }
}

function findGuestIndex(guests, id) {
  const key = String(id || '').trim();
  return guests.findIndex((g) => g.id === key || g.invitationId === key);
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

/* ------------------------------- Guests ---------------------------------- */

export function getGuests() {
  return readGuests()
    .map(withLink)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function getGuestByInvitationId(invitationId) {
  const key = String(invitationId || '').trim();
  if (!key || !INVITATION_ID_REGEX.test(key)) return null;
  const guests = readGuests();
  const index = findGuestIndex(guests, key);
  return index === -1 ? null : withLink(guests[index]);
}

export function addGuest(input, maybePhone) {
  const data = typeof input === 'string' ? { name: input, phone: maybePhone } : input || {};
  const name = validateName(data.name);
  const phone = validatePhone(data.phone);

  const guests = readGuests();
  let invitationId = '';
  for (let attempt = 0; attempt < 10 && !invitationId; attempt += 1) {
    const candidate = generateInvitationId();
    if (findGuestIndex(guests, candidate) === -1) invitationId = candidate;
  }
  if (!invitationId) throw new Error('Could not generate a unique invitation ID. Please try again.');

  const timestamp = nowISO();
  const guest = normalizeGuest({
    id: invitationId,
    invitationId,
    name,
    phone,
    category: GUEST_CATEGORIES.includes(data.category) ? data.category : 'Other',
    createdAt: timestamp,
    updatedAt: timestamp,
    invitationLink: buildInvitationLink(invitationId),
    rsvp: null,
    rsvpStatus: 'pending',
    wish: '',
    lastSharedAt: null,
    lastSharedVia: null,
    shareHistory: [],
  });
  guests.push(guest);
  writeGuests(guests);
  return withLink(guest);
}

export function updateGuest(id, patch = {}) {
  const guests = readGuests();
  const index = findGuestIndex(guests, id);
  if (index === -1) throw new Error('Guest not found.');
  if (patch && patch.name !== undefined) guests[index].name = validateName(patch.name);
  if (patch && patch.phone !== undefined) guests[index].phone = validatePhone(patch.phone);
  if (patch && patch.category !== undefined && GUEST_CATEGORIES.includes(patch.category)) {
    guests[index].category = patch.category;
  }
  guests[index].updatedAt = nowISO();
  writeGuests(guests);
  return withLink(guests[index]);
}

export function deleteGuest(id) {
  const guests = readGuests();
  const index = findGuestIndex(guests, id);
  if (index === -1) throw new Error('Guest not found.');
  guests.splice(index, 1);
  writeGuests(guests);
  return true;
}

export function clearAllGuests() {
  writeGuests([]);
  try {
    localStorage.removeItem(LEGACY_RSVPS_KEY);
    localStorage.removeItem(LEGACY_WISHES_KEY);
  } catch {
    /* ignore */
  }
  return true;
}

/* --------------------------- RSVP and wishes ------------------------------ */

export function saveRSVP(first, second) {
  const { guestId, data } = resolveGuestTarget(first, second);
  const attendance = data.attendance === 'declined' ? 'declined' : data.attendance === 'confirmed' ? 'confirmed' : null;
  if (!attendance) throw new Error('Please choose whether you can attend.');

  const guests = readGuests();
  const index = findGuestIndex(guests, guestId);
  if (index === -1) throw new Error('Guest not found.');

  guests[index].rsvp = {
    attendance,
    guestCount: attendance === 'confirmed' ? Math.max(1, Math.min(10, Number(data.guestCount) || 1)) : 0,
    message: String(data.message || '').trim().slice(0, MAX_TEXT_LENGTH),
    submittedAt: nowISO(),
  };
  guests[index].rsvpStatus = attendance;
  guests[index].updatedAt = nowISO();
  writeGuests(guests);
  return withLink(guests[index]);
}

export function saveWish(first, second) {
  const { guestId, data } = resolveGuestTarget(first, second);
  const text = String(
    typeof data === 'string' ? data : data.wish || data.text || ''
  ).trim().slice(0, MAX_TEXT_LENGTH);
  if (!text) throw new Error('Please write a wish before sending.');

  const guests = readGuests();
  const index = findGuestIndex(guests, guestId);
  if (index === -1) throw new Error('Guest not found.');

  guests[index].wish = text;
  guests[index].wishSubmittedAt = nowISO();
  guests[index].wishIsApproved = false;
  guests[index].updatedAt = nowISO();
  writeGuests(guests);
  return withLink(guests[index]);
}

// Latest RSVP/wish per guest, shaped like the lists the admin pages render.
export function getRsvps() {
  return getGuests()
    .filter((g) => g.rsvp)
    .map((g) => ({
      id: g.invitationId,
      guestId: g.id,
      invitationId: g.invitationId,
      attendance: g.rsvp.attendance,
      guestCount: g.rsvp.guestCount,
      message: g.rsvp.message,
      submittedAt: g.rsvp.submittedAt,
    }))
    .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
}

export function deleteRsvp(id) {
  const guests = readGuests();
  const index = findGuestIndex(guests, id);
  if (index === -1) throw new Error('RSVP not found.');
  guests[index].rsvp = null;
  guests[index].rsvpStatus = 'pending';
  guests[index].updatedAt = nowISO();
  writeGuests(guests);
  return true;
}

export function setRsvpStatus(id, status) {
  const guests = readGuests();
  const index = findGuestIndex(guests, id);
  if (index === -1) throw new Error('Guest not found.');
  if (status === 'pending') {
    guests[index].rsvp = null;
    guests[index].rsvpStatus = 'pending';
  } else if (status === 'confirmed' || status === 'declined') {
    guests[index].rsvpStatus = status;
    if (guests[index].rsvp) guests[index].rsvp.attendance = status;
  }
  guests[index].updatedAt = nowISO();
  writeGuests(guests);
  return withLink(guests[index]);
}

export function getWishes() {
  return getGuests()
    .filter((g) => g.wish && g.wish.trim())
    .map((g) => ({
      id: g.invitationId,
      guestId: g.id,
      invitationId: g.invitationId,
      wish: g.wish,
      isApproved: Boolean(g.wishIsApproved),
      createdAt: g.wishSubmittedAt || g.createdAt,
    }))
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

export function setWishApproved(id, isApproved) {
  const guests = readGuests();
  const index = findGuestIndex(guests, id);
  if (index === -1) throw new Error('Wish not found.');
  guests[index].wishIsApproved = Boolean(isApproved);
  guests[index].updatedAt = nowISO();
  writeGuests(guests);
  return withLink(guests[index]);
}

export function deleteWish(id) {
  const guests = readGuests();
  const index = findGuestIndex(guests, id);
  if (index === -1) throw new Error('Wish not found.');
  guests[index].wish = '';
  guests[index].wishSubmittedAt = null;
  guests[index].wishIsApproved = false;
  guests[index].updatedAt = nowISO();
  writeGuests(guests);
  return true;
}

/* ------------------------------ Sharing ----------------------------------- */

export function recordShare(id, via) {
  const guests = readGuests();
  const index = findGuestIndex(guests, id);
  if (index === -1) throw new Error('Guest not found.');
  const channel = String(via || 'copy').trim() || 'copy';
  const at = nowISO();
  guests[index].lastSharedAt = at;
  guests[index].lastSharedVia = channel;
  guests[index].shareHistory = [...(guests[index].shareHistory || []), { via: channel, at }];
  guests[index].updatedAt = at;
  writeGuests(guests);
  return withLink(guests[index]);
}

export function getInvitationLink(guestOrId) {
  const id = typeof guestOrId === 'string'
    ? guestOrId
    : guestOrId?.invitationId || guestOrId?.id || '';
  return id ? buildInvitationLink(id) : '';
}

/* --------------------- Service objects used by the UI --------------------- */

export const GuestService = {
  async list() { return getGuests(); },
  async getByInvitationId(invitationId) { return getGuestByInvitationId(invitationId); },
  async create(values) { return addGuest(values); },
  async update(id, values) { return updateGuest(id, values); },
  async remove(id) { return deleteGuest(id); },
  async markShared(id, channel) { return recordShare(id, channel); },
  async setRsvpStatus(id, status) { return setRsvpStatus(id, status); },
};

export const RsvpService = {
  async list() { return getRsvps(); },
  async submit({ guest, attendance, guestCount, message }) {
    return saveRSVP(guest?.id || guest?.invitationId, { attendance, guestCount, message });
  },
  async remove(id) { return deleteRsvp(id); },
};

export const WishService = {
  async list() { return getWishes(); },
  async submit({ guest, wish }) {
    return saveWish(guest?.id || guest?.invitationId, wish);
  },
  async setApproved(id, isApproved) { return setWishApproved(id, isApproved); },
  async remove(id) { return deleteWish(id); },
};
