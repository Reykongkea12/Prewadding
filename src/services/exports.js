import { ADMIN_UID, auth, isFirebaseConfigured } from '../lib/firebase';

/* ============================================================================
 * Admin-only JSON / CSV export helpers.
 *
 * Data is passed in from the live Firestore snapshots (useWeddingData /
 * useWeddingGifts), so exports always match what the admin sees on screen.
 * Exports contain guest contact details, so every function refuses to run
 * unless the signed-in Firebase user is the admin (demo mode, where Firebase
 * is not configured, is allowed because it is local-only).
 * ========================================================================== */

export function isExportAllowed() {
  if (!isFirebaseConfigured) return true;
  const user = auth && auth.currentUser;
  return Boolean(user) && user.uid === ADMIN_UID;
}

function requireAdmin() {
  if (!isExportAllowed()) {
    throw new Error('Only the signed-in admin account can export guest data.');
  }
}

function timestampSlug(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours()
  )}${pad(date.getMinutes())}`;
}

export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportJSON(baseName, collection, records) {
  requireAdmin();
  const payload = {
    collection,
    exportedAt: new Date().toISOString(),
    count: records.length,
    records,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  downloadBlob(`${baseName}-${timestampSlug()}.json`, blob);
  return records.length;
}

/* ---------------------------------- CSV ---------------------------------- */

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Prevent spreadsheet formula injection (Excel / Google Sheets).
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCSV(columns, rows) {
  const header = columns.map((c) => csvCell(c.label || c.key)).join(',');
  const body = rows.map((row) =>
    columns
      .map((c) => csvCell(typeof c.value === 'function' ? c.value(row) : row[c.key]))
      .join(',')
  );
  // UTF-8 BOM so Excel opens Khmer text correctly.
  return `\ufeff${[header, ...body].join('\r\n')}\r\n`;
}

function exportCSV(baseName, collection, columns, rows) {
  requireAdmin();
  const blob = new Blob([toCSV(columns, rows)], {
    type: 'text/csv;charset=utf-8',
  });
  downloadBlob(`${baseName}-${timestampSlug()}.csv`, blob);
  return rows.length;
}

/* ------------------------------- Guest list ------------------------------ */

const GUEST_COLUMNS = [
  { key: 'guestId', label: 'guestId' },
  { key: 'guestName', label: 'guestName' },
  { key: 'phone', label: 'phone' },
  { key: 'category', label: 'category' },
  { key: 'rsvpStatus', label: 'rsvpStatus' },
  { key: 'invitationUrl', label: 'invitationUrl' },
  { key: 'createdAt', label: 'createdAt' },
  { key: 'lastSharedAt', label: 'lastSharedAt' },
  { key: 'lastSharedVia', label: 'lastSharedVia' },
];

function guestRecord(g) {
  return {
    guestId: g.guestId || g.id || g.invitationId || '',
    guestName: g.guestName || g.name || '',
    phone: g.phone || '',
    category: g.category || '',
    rsvpStatus: g.rsvp?.attendance || g.rsvpStatus || 'pending',
    invitationUrl: g.invitationUrl || g.invitationLink || '',
    createdAt: g.createdAt || '',
    lastSharedAt: g.lastSharedAt || '',
    lastSharedVia: g.lastSharedVia || '',
  };
}

export function exportGuestsJSON(guests = []) {
  return exportJSON('guests', 'guests', guests.map(guestRecord));
}

export function exportGuestsCSV(guests = []) {
  return exportCSV('guests', 'guests', GUEST_COLUMNS, guests.map(guestRecord));
}

/* --------------------------------- RSVPs --------------------------------- */

const RSVP_COLUMNS = [
  { key: 'guestId', label: 'guestId' },
  { key: 'guestName', label: 'guestName' },
  { key: 'response', label: 'response' },
  { key: 'numberOfGuests', label: 'numberOfGuests' },
  { key: 'message', label: 'message' },
  { key: 'createdAt', label: 'createdAt' },
  { key: 'updatedAt', label: 'updatedAt' },
];

function rsvpRecord(r, guestName) {
  const response = r.response || (r.attendance === 'declined' ? 'cannot_attend' : 'attending');
  return {
    guestId: r.guestId || r.invitationId || r.id || '',
    guestName: r.guestName || guestName || '',
    response,
    numberOfGuests: Number(r.numberOfGuests ?? r.guestCount) || 0,
    message: r.message || '',
    createdAt: r.createdAt || r.submittedAt || '',
    updatedAt: r.updatedAt || r.submittedAt || '',
  };
}

export function exportRsvpsJSON(rsvps = [], guestNames = new Map()) {
  return exportJSON(
    'rsvps',
    'rsvps',
    rsvps.map((r) => rsvpRecord(r, guestNames.get(r.invitationId || r.guestId)))
  );
}

export function exportRsvpsCSV(rsvps = [], guestNames = new Map()) {
  return exportCSV(
    'rsvps',
    'rsvps',
    RSVP_COLUMNS,
    rsvps.map((r) => rsvpRecord(r, guestNames.get(r.invitationId || r.guestId)))
  );
}

/* --------------------------------- Wishes -------------------------------- */

const WISH_COLUMNS = [
  { key: 'guestId', label: 'guestId' },
  { key: 'guestName', label: 'guestName' },
  { key: 'wish', label: 'wish' },
  { key: 'isApproved', label: 'isApproved' },
  { key: 'createdAt', label: 'createdAt' },
];

function wishRecord(w, guestName) {
  return {
    guestId: w.guestId || w.invitationId || w.id || '',
    guestName: w.guestName || guestName || '',
    wish: w.wish || '',
    isApproved: Boolean(w.isApproved),
    createdAt: w.createdAt || '',
  };
}

export function exportWishesJSON(wishes = [], guestNames = new Map()) {
  return exportJSON(
    'wishes',
    'wishes',
    wishes.map((w) => wishRecord(w, guestNames.get(w.invitationId || w.guestId)))
  );
}

export function exportWishesCSV(wishes = [], guestNames = new Map()) {
  return exportCSV(
    'wishes',
    'wishes',
    WISH_COLUMNS,
    wishes.map((w) => wishRecord(w, guestNames.get(w.invitationId || w.guestId)))
  );
}

/* ------------------------------ Wedding gifts ---------------------------- */

const GIFT_COLUMNS = [
  { key: 'guestId', label: 'guestId' },
  { key: 'guestName', label: 'guestName' },
  { key: 'phone', label: 'phone' },
  { key: 'amount', label: 'amount' },
  { key: 'currency', label: 'currency' },
  { key: 'message', label: 'message' },
  { key: 'paymentStatus', label: 'paymentStatus' },
  { key: 'receiptImageUrl', label: 'receiptImageUrl' },
  { key: 'createdAt', label: 'createdAt' },
  { key: 'updatedAt', label: 'updatedAt' },
];

function giftRecord(g) {
  return {
    guestId: g.guestId || g.id || '',
    guestName: g.guestName || '',
    phone: g.phone || '',
    amount: Number(g.amount) || 0,
    currency: g.currency === 'KHR' ? 'KHR' : 'USD',
    message: g.message || '',
    paymentStatus: g.paymentStatus || 'pending_verification',
    receiptImageUrl: g.receiptImageUrl || '',
    createdAt: g.createdAt || '',
    updatedAt: g.updatedAt || g.createdAt || '',
  };
}

export function exportGiftsJSON(gifts = []) {
  return exportJSON('wedding-gifts', 'weddingGifts', gifts.map(giftRecord));
}

export function exportGiftsCSV(gifts = []) {
  return exportCSV('wedding-gifts', 'weddingGifts', GIFT_COLUMNS, gifts.map(giftRecord));
}
