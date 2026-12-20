import { collection, doc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { db, firebaseConfigError, isFirebaseConfigured, storage } from '../lib/firebase';

/* ============================================================================
 * Remote wedding gifts (guests who cannot attend).
 *
 * Firestore: weddingGifts/{giftId}
 *   guestId, guestName, phone, amount, currency, message, attendanceType,
 *   paymentStatus, receiptImageUrl, createdAt, updatedAt
 *
 * Storage:   wedding/gift-receipts/{uniqueFileName}
 *
 * Security notes:
 *   - attendanceType and paymentStatus are ALWAYS forced by this module. A
 *     value submitted by the guest form (or any browser console call) is
 *     ignored, and firestore.rules rejects anything other than
 *     'cannot_attend' / 'pending_verification' on create.
 *   - Guests can only create; listing and payment status updates are done by
 *     the signed-in admin (see firestore.rules / storage.rules).
 * ========================================================================== */

export const WEDDING_GIFTS_COLLECTION = 'weddingGifts';
export const GIFT_RECEIPTS_FOLDER = 'wedding/gift-receipts';

export const GIFT_CURRENCIES = ['USD', 'KHR'];
export const GIFT_PAYMENT_STATUSES = ['pending_verification', 'verified', 'rejected'];
export const GIFT_ATTENDANCE_TYPE = 'cannot_attend';

export const MAX_GIFT_AMOUNT = 1000000;
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
export const RECEIPT_ACCEPT = 'image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

// MIME type -> stored file extension (jpg, jpeg and webp only — never trust
// the raw file name when building the Storage path).
const RECEIPT_MIME_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const RECEIPT_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

const PHONE_REGEX = /^[+\d][\d\s\-()]{5,19}$/;
const MAX_NAME_LENGTH = 80;
const MAX_PHONE_LENGTH = 30;
const MAX_MESSAGE_LENGTH = 1000;

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      firebaseConfigError ||
        'Firebase Firestore is not configured. Add your VITE_FIREBASE_* values to .env.local (and Vercel env vars) to enable wedding gifts.'
    );
  }
  return db;
}

function requireStorage() {
  if (!isFirebaseConfigured || !storage) {
    throw new Error(
      firebaseConfigError ||
        'Firebase Storage is not configured (VITE_FIREBASE_STORAGE_BUCKET is missing), so receipt screenshots cannot be uploaded.'
    );
  }
  return storage;
}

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

function codedError(message, code) {
  const err = new Error(message);
  err.code = code;
  return err;
}

// Turns raw Firestore/Storage failures into clear, actionable messages.
function wrapFirestoreError(err, action) {
  if (!err || typeof err.message !== 'string') return err;
  if (err.code === 'permission-denied') {
    return new Error(
      `${action} Firestore permission denied. Publish the latest firestore.rules ` +
        '(Firebase Console → Firestore Database → Rules → Publish), and make sure only the admin account lists or updates gifts.'
    );
  }
  if (err.code === 'unavailable') {
    return new Error(`${action} Firestore is unavailable right now. Check your internet connection and try again.`);
  }
  return new Error(`${action} (${err.code || 'error'}: ${err.message})`);
}

function randomToken(length = 12) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (let i = 0; i < length; i += 1) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

/* ------------------------------ Receipt files ----------------------------- */

// Throws an Error with `code` = 'receipt/type' | 'receipt/size' | 'receipt/empty'
// so the form can show a localized message before anything is uploaded.
export function validateReceiptFile(file) {
  if (!file) return null;
  const size = Number(file.size) || 0;
  if (size <= 0) {
    throw codedError('The selected receipt file is empty. Please choose another image.', 'receipt/empty');
  }
  const type = String(file.type || '').toLowerCase();
  const ext = String(file.name || '').split('.').pop().toLowerCase();
  const typeAccepted = Boolean(RECEIPT_MIME_EXTENSIONS[type]);
  const extAccepted = RECEIPT_EXTENSIONS.includes(ext);
  // When the browser reports a MIME type it must be one of the accepted ones;
  // otherwise fall back to the file extension.
  if (type ? !typeAccepted : !extAccepted) {
    throw codedError('Receipt must be a JPG, JPEG, PNG or WEBP image.', 'receipt/type');
  }
  if (size > RECEIPT_MAX_BYTES) {
    throw codedError('Receipt image must be 5 MB or smaller.', 'receipt/size');
  }
  return file;
}

function receiptExtension(file) {
  const type = String(file.type || '').toLowerCase();
  if (RECEIPT_MIME_EXTENSIONS[type]) return RECEIPT_MIME_EXTENSIONS[type];
  const ext = String(file.name || '').split('.').pop().toLowerCase();
  return ext === 'jpeg' ? 'jpg' : RECEIPT_EXTENSIONS.includes(ext) ? ext : 'jpg';
}

function receiptContentType(file) {
  const type = String(file.type || '').toLowerCase();
  if (type === 'image/jpg') return 'image/jpeg';
  if (RECEIPT_MIME_EXTENSIONS[type]) return type;
  const ext = receiptExtension(file);
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

// Uploads a receipt screenshot to wedding/gift-receipts/{uniqueFileName}
// and returns its download URL. Rejects empty files, wrong types and >5 MB.
export async function uploadGiftReceipt(file) {
  validateReceiptFile(file);
  if (!file) throw codedError('Please choose a receipt image to upload.', 'receipt/empty');
  const bucket = requireStorage();
  const uniqueName = `${Date.now()}-${randomToken(12)}.${receiptExtension(file)}`;
  const storageRef = ref(bucket, `${GIFT_RECEIPTS_FOLDER}/${uniqueName}`);
  try {
    await uploadBytes(storageRef, file, { contentType: receiptContentType(file) });
    return await getDownloadURL(storageRef);
  } catch (err) {
    if (err && err.code === 'storage/unauthorized') {
      throw new Error(
        'Receipt upload was denied. Publish the latest storage.rules (Firebase Console → Storage → Rules → Publish) and check the file type and size.'
      );
    }
    if (err && err.code === 'storage/canceled') {
      throw new Error('Receipt upload was cancelled. Please try again.');
    }
    throw new Error(
      `Could not upload the receipt image${err && err.code ? ` (${err.code})` : ''}. ` +
        'Make sure Firebase Storage is enabled (Firebase Console → Storage → Get started) ' +
        'and the latest storage.rules are published, then try again.'
    );
  }
}

/* --------------------------------- Mapping -------------------------------- */

export function mapGift(id, data = {}) {
  const status = String(data.paymentStatus || '');
  return {
    id,
    guestId: data.guestId || id,
    guestName: String(data.guestName || '').trim(),
    phone: String(data.phone || '').trim(),
    amount: Number(data.amount) || 0,
    currency: data.currency === 'KHR' ? 'KHR' : 'USD',
    message: String(data.message || ''),
    attendanceType: data.attendanceType || GIFT_ATTENDANCE_TYPE,
    paymentStatus: GIFT_PAYMENT_STATUSES.includes(status) ? status : 'pending_verification',
    receiptImageUrl: String(data.receiptImageUrl || ''),
    createdAt: toISO(data.createdAt),
    updatedAt: toISO(data.updatedAt) || toISO(data.createdAt),
  };
}

export function formatGiftAmount(amount, currency) {
  const value = Number(amount) || 0;
  if (currency === 'KHR') return `${Math.round(value).toLocaleString('en-US')} ៛`;
  return `$${value.toFixed(2)}`;
}

/* ------------------------------- Submission ------------------------------- */

function normalizeAmount(rawAmount, currency) {
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Please enter a gift amount greater than zero.');
  }
  if (amount > MAX_GIFT_AMOUNT) {
    throw new Error(`Gift amount must be ${MAX_GIFT_AMOUNT.toLocaleString('en-US')} or less.`);
  }
  // KHR gifts are whole riel; USD gifts keep two decimals.
  const normalized = currency === 'KHR' ? Math.round(amount) : Math.round(amount * 100) / 100;
  if (normalized <= 0) {
    throw new Error('Please enter a gift amount greater than zero.');
  }
  return normalized;
}

// Validates the guest input, uploads the optional receipt and creates the
// weddingGifts document. Returns the saved record.
export async function submitWeddingGift(input = {}) {
  const firestoreDb = requireDb();

  const guestName = String(input.guestName || '').trim();
  if (!guestName) throw new Error('Guest name is required.');
  if (guestName.length > MAX_NAME_LENGTH) {
    throw new Error(`Name must be ${MAX_NAME_LENGTH} characters or fewer.`);
  }

  const phone = String(input.phone || '').trim();
  if (phone && (phone.length > MAX_PHONE_LENGTH || !PHONE_REGEX.test(phone))) {
    throw new Error('Enter a valid phone number (digits, +, spaces).');
  }

  const currency = GIFT_CURRENCIES.includes(input.currency) ? input.currency : null;
  if (!currency) throw new Error('Please choose a currency (USD or KHR).');

  const amount = normalizeAmount(input.amount, currency);
  const message = String(input.message || '').trim().slice(0, MAX_MESSAGE_LENGTH);

  let receiptImageUrl = '';
  if (input.receiptFile) {
    receiptImageUrl = await uploadGiftReceipt(input.receiptFile);
  }

  // Never trust payment fields from the caller: attendance and payment status
  // are hard-coded so nothing can arrive pre-verified.
  // A client-generated id is used so guestId == the document id in one write.
  const giftRef = doc(collection(firestoreDb, WEDDING_GIFTS_COLLECTION));
  const giftId = giftRef.id;
  const docData = {
    guestId: giftId,
    guestName,
    phone,
    amount,
    currency,
    message,
    attendanceType: GIFT_ATTENDANCE_TYPE,
    paymentStatus: 'pending_verification',
    receiptImageUrl,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(giftRef, docData);
  } catch (err) {
    throw wrapFirestoreError(err, 'Could not send your wedding gift.');
  }

  const now = new Date().toISOString();
  return mapGift(giftId, { ...docData, guestId: giftId, createdAt: now, updatedAt: now });
}

/* ------------------------- Admin list & verification ---------------------- */

function sortGifts(gifts) {
  return gifts.slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

export async function getWeddingGifts() {
  const firestoreDb = requireDb();
  let snap;
  try {
    snap = await getDocs(collection(firestoreDb, WEDDING_GIFTS_COLLECTION));
  } catch (err) {
    throw wrapFirestoreError(err, 'Could not load the wedding gifts.');
  }
  return sortGifts(snap.docs.map((d) => mapGift(d.id, d.data())));
}

// Admin only (enforced by firestore.rules). Real-time listener for the gifts
// list; returns the unsubscribe function. `onError` receives a readable Error.
export function subscribeWeddingGifts(onData, onError) {
  const firestoreDb = requireDb();
  return onSnapshot(
    query(collection(firestoreDb, WEDDING_GIFTS_COLLECTION)),
    (snap) => {
      onData(sortGifts(snap.docs.map((d) => mapGift(d.id, d.data()))));
    },
    (err) => {
      if (typeof onError === 'function') {
        onError(wrapFirestoreError(err, 'Could not load the wedding gifts.'));
      }
    }
  );
}

// Admin only (enforced by firestore.rules). Accepts a valid payment status
// only — 'pending_verification' | 'verified' | 'rejected'.
export async function setWeddingGiftPaymentStatus(id, status) {
  const firestoreDb = requireDb();
  const key = String(id || '').trim();
  if (!key) throw new Error('Gift record not found.');
  if (!GIFT_PAYMENT_STATUSES.includes(status)) {
    throw new Error('Invalid payment status.');
  }
  try {
    await updateDoc(doc(firestoreDb, WEDDING_GIFTS_COLLECTION, key), {
      paymentStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw wrapFirestoreError(err, 'Could not update the payment status.');
  }
  return { id: key, paymentStatus: status };
}

// Service object used by the admin page (matches GuestService / RsvpService).
export const WeddingGiftService = {
  async list() {
    return getWeddingGifts();
  },
  subscribe(onData, onError) {
    return subscribeWeddingGifts(onData, onError);
  },
  async submit(values) {
    return submitWeddingGift(values);
  },
  async setPaymentStatus(id, status) {
    return setWeddingGiftPaymentStatus(id, status);
  },
};
