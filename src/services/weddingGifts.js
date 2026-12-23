import { collection, doc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

import { auth, db, firebaseConfigError, isFirebaseConfigured } from '../lib/firebase';

import { uploadReceiptToCloudinary, getCloudinaryUrl } from './cloudinaryUpload';

/* ============================================================================
 * Remote wedding gifts (guests who cannot attend).
 *
 * Firestore: weddingGifts/{giftId}
 *   guestId, guestName, phone, amount, currency, message, attendanceType,
 *   paymentStatus, receiptImageUrl, receiptPublicId, createdAt, updatedAt
 *
 * Cloudinary: receipt images uploaded via unsigned upload preset.
 *   - secure_url is saved as receiptImageUrl
 *   - public_id is saved as receiptPublicId
 *   - No Firebase Storage bucket needed for receipts anymore.
 *
 * Security notes:
 *   - attendanceType and paymentStatus are ALWAYS forced by this module. A
 *     value submitted by the guest form (or any browser console call) is
 *     ignored, and firestore.rules rejects anything other than
 *     'cannot_attend' / 'pending_verification' on create.
 *   - Guests can only create; listing and payment status updates are done by
 *     the signed-in admin (see firestore.rules).
 * ========================================================================== */

export const WEDDING_GIFTS_COLLECTION = 'weddingGifts';

export const GIFT_CURRENCIES = ['USD', 'KHR'];
export const GIFT_PAYMENT_STATUSES = ['pending_verification', 'verified', 'rejected'];
export const GIFT_ATTENDANCE_TYPE = 'cannot_attend';

export const MAX_GIFT_AMOUNT = 1000000;
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
export const RECEIPT_ACCEPT = 'image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

// MIME type -> stored file extension (jpg, jpeg and webp only — never trust
// the raw file name when building the Cloudinary path).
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

/* ------------------------------ Receipt files ----------------------------- */

/**
 * Validate receipt file on the frontend.
 * Throws Error with code 'receipt/type' | 'receipt/size' | 'receipt/empty'
 */
/**
 * Validate receipt file on the frontend.
 * Throws Error with code 'receipt/type' | 'receipt/size' | 'receipt/empty'
 * @param {File} file - The receipt file selected by the user
 * @returns {File} The validated file (same reference)
 */
export function validateReceiptFile(file) {
  if (!file) return null;
  const size = Number(file.size) || 0;
  if (size <= 0) {
    throw new Error('The selected receipt file is empty. Please choose another image.');
  }
  if (size > RECEIPT_MAX_BYTES) {
    throw new Error('Receipt image must be 5 MB or smaller.');
  }
  const type = String(file.type || '').toLowerCase();
  const ext = String(file.name || '').split('.').pop().toLowerCase();
  const typeAccepted = Object.values(RECEIPT_MIME_EXTENSIONS).includes(
    type === 'image/jpeg' ? 'jpg' : type === 'image/jpg' ? 'jpg' : type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : null
  );
  const extAccepted = RECEIPT_EXTENSIONS.includes(ext);
  if (type ? !typeAccepted : !extAccepted) {
    throw new Error('Receipt must be a JPG, JPEG, PNG or WEBP image.');
  }
  return file;
}

/**
 * Upload receipt to Cloudinary using an unsigned upload preset.
 * Returns { secure_url, public_id } on success, or throws an Error.
 *
 * Frontend-only: no API_SECRET is ever sent from the browser.
 * The unsigned preset must be configured in Cloudinary console to allow
 * only JPG/JPEG/PNG/WebP and limit size (e.g. 5 MB).
 */
async function cloudinaryUploadReceipt(file) {
  if (!file) throw new Error('No file selected for upload.');

  // Frontend validation: type + size
  const size = Number(file.size) || 0;
  if (size <= 0) {
    throw new Error('The selected receipt file is empty. Please choose another image.');
  }
  if (size > 5 * 1024 * 1024) {
    throw new Error('Receipt image must be 5 MB or smaller.');
  }

  const type = String(file.type || '').toLowerCase();
  const ext = String(file.name || '').split('.').pop().toLowerCase();
  const acceptedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const acceptedExts = ['jpg', 'jpeg', 'png', 'webp'];

  const typeAccepted = acceptedTypes.includes(type);
  const extAccepted = acceptedExts.includes(ext);
  if (type ? !typeAccepted : !extAccepted) {
    throw new Error('Receipt must be a JPG, JPEG, PNG or WEBP image.');
  }

  // Build FormData for Cloudinary unsigned upload
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
  // Cloudinary generates a public_id if not specified; we include a simple one
  // based on timestamp so the guest's folder is predictable but unguessable.
  formData.append('timestamp', Math.floor(Date.now() / 1000));
  // Optional: add context tag for easier searching
  formData.append('context', 'khmer-wedding-receipt');

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET) {
    throw new Error('Cloudinary is not configured.');
  }

  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Cloudinary upload failed: ${response.status} ${response.statusText} - ${errorText}`
      );
    }

    const result = await response.json();

    if (result.error) {
      throw new Error(`Cloudinary error: ${result.error.message || 'Unknown error'}`);
    }

    return {
      secure_url: result.secure_url,
      public_id: result.public_id,
    };
  } catch (err) {
    // Re-throw with a user-friendly message
    if (err instanceof Error) throw err;
    throw new Error('Could not upload the receipt image to Cloudinary.');
  }
}

/* ------------------------------- Submission ------------------------------- */

// Validates the guest input, uploads the optional receipt via Cloudinary and
// creates the weddingGifts document. Returns the saved record.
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

  const amount = input.amount !== undefined ? Number(input.amount) : 0;
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Please enter a gift amount greater than zero.');
  }
  if (amount > MAX_GIFT_AMOUNT) {
    throw new Error(`Gift amount must be ${MAX_GIFT_AMOUNT.toLocaleString('en-US')} or less.`);
  }
  const normalized = input.currency === 'KHR' ? Math.round(amount) : Math.round(amount * 100) / 100;
  if (normalized <= 0) {
    throw new Error('Please enter a gift amount greater than zero.');
  }
  const message = String(input.message || '').trim().slice(0, MAX_MESSAGE_LENGTH);

  let receiptImageUrl = '';
  let receiptPublicId = '';
  if (input.receiptFile) {
    try {
      const cloudinaryResult = await cloudinaryUploadReceipt(input.receiptFile);
      receiptImageUrl = cloudinaryResult.secure_url;
      receiptPublicId = cloudinaryResult.public_id;
    } catch (err) {
      throw new Error(
        `Could not upload the receipt image: ${err && err.message ? err.message : 'Unknown error'}`
      );
    }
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
    receiptPublicId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(giftRef, docData);
  } catch (err) {
    throw new Error(
      `Could not send your wedding gift. ${
        err && err.message ? err.message : 'Unknown error'
      }`
    );
  }

  const now = new Date().toISOString();
  return {
    id: giftId,
    guestName,
    amount,
    currency,
    message,
    attendanceType: GIFT_ATTENDANCE_TYPE,
    paymentStatus: 'pending_verification',
    receiptImageUrl,
    receiptPublicId,
    createdAt: now,
    updatedAt: now,
  };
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
    throw new Error(
      `Could not load the wedding gifts. ${
        err && err.message ? err.message : 'Unknown error'
      }`
    );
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
        onError(new Error(`Could not load the wedding gifts. ${err && err.message ? err.message : 'Unknown error'}`));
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
    throw new Error(
      `Could not update the payment status. ${
        err && err.message ? err.message : 'Unknown error'
      }`
    );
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

/* ---------------------------- Mapping ------------------------------- */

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
    receiptPublicId: String(data.receiptPublicId || ''),
    createdAt: data.createdAt ? new Date(data.createdAt).toISOString() : null,
    updatedAt: data.updatedAt ? new Date(data.updatedAt).toISOString() : null,
  };
}

export function formatGiftAmount(amount, currency) {
  const value = Number(amount) || 0;
  if (currency === 'KHR') return `${Math.round(value).toLocaleString('en-US')} ៛`;
  return `$${value.toFixed(2)}`;
}