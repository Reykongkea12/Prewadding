import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';

import {
  auth,
  db,
  firebaseConfigError,
  isFirebaseConfigured,
  storage,
} from '../lib/firebase';

export const RSVP_PHOTO_FOLDER = 'wedding-gallery';

export const RSVP_PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const RSVP_PHOTO_MAX_FILES = 10;
export const RSVP_PHOTO_ACCEPT = 'image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

export const RSVP_PHOTO_MAX_NAME_LENGTH = 80;
export const RSVP_PHOTO_MAX_FILE_NAME_LENGTH = 200;

const PHOTO_MIME_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const PHOTO_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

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

function wrapStorageError(err, action = 'Could not upload the photo.') {
  if (!err) return new Error(action);
  if (err.code === 'storage/unauthorized') {
    return new Error(
      'Photo upload was denied. Publish the latest storage.rules (Firebase Console → Storage → Rules → Publish) and check the file type and size.'
    );
  }
  if (err.code === 'storage/canceled') {
    return new Error('Photo upload was cancelled. Please try again.');
  }
  if (err.code === 'storage/object-not-found') {
    return new Error('The photo file no longer exists in Firebase Storage.');
  }
  if (err.code === 'storage/retry-limit-exceeded') {
    return new Error('Photo upload timed out. Check your internet connection and try again.');
  }
  return new Error(
    `${action}${err.code ? ` (${err.code})` : ''} Make sure Firebase Storage is enabled ` +
      '(Firebase Console → Storage → Get started) and the latest storage.rules are published, then try again.'
  );
}

function wrapAuthError(err) {
  const code = err && err.code ? String(err.code) : '';
  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return new Error(
      'Guest photo sign-in is not enabled. Open Firebase Console → Authentication → Sign-in method → Anonymous and enable it.'
    );
  }
  if (code === 'auth/network-request-failed') {
    return new Error('Network error. Check your internet connection and try again.');
  }
  return new Error(
    `Could not start a guest photo session${code ? ` (${code})` : ''}. Please try again in a moment.`
  );
}

/* ---------------------------------- Validation ------------------------------ */

// Throws an Error with `code` = 'photo/type' | 'photo/size' | 'photo/empty'
export function validateUserPhotoFile(file) {
  if (!file) return null;
  const size = Number(file.size) || 0;
  if (size <= 0) {
    throw codedError('The selected photo is empty. Please choose another image.', 'photo/empty');
  }
  const type = String(file.type || '').toLowerCase();
  const ext = String(file.name || '').split('.').pop().toLowerCase();
  const typeAccepted = Boolean(PHOTO_MIME_EXTENSIONS[type]);
  const extAccepted = PHOTO_EXTENSIONS.includes(ext);
  if (type ? !typeAccepted : !extAccepted) {
    throw codedError('Photo must be a JPG, JPEG, PNG or WEBP image.', 'photo/type');
  }
  if (size > RSVP_PHOTO_MAX_BYTES) {
    throw codedError('Photo must be 10 MB or smaller.', 'photo/size');
  }
  return file;
}

// The stored file extension + normalized content type (image/jpg -> image/jpeg)
export function photoFileInfo(file) {
  const type = String((file && file.type) || '').toLowerCase();
  const rawExt = String((file && file.name) || '').split('.').pop().toLowerCase();
  let extension = PHOTO_MIME_EXTENSIONS[type];
  if (!extension) {
    extension = rawExt === 'jpeg' ? 'jpg' : PHOTO_EXTENSIONS.includes(rawExt) ? rawExt : 'jpg';
  }
  if (extension === 'jpeg') extension = 'jpg';
  const contentType = extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg';
  return { extension, contentType };
}

/* --------------------------------- Session ---------------------------------- */

let sessionPromise = null;

async function currentUserWhenReady() {
  if (auth && typeof auth.authStateReady === 'function') {
    try {
      await auth.authStateReady();
    } catch {
      /* ignore — fall through to auth.currentUser */
    }
  }
  return auth ? auth.currentUser : null;
}

// Returns the signed-in Firebase user. An existing session (the admin, or an
// earlier anonymous guest session on this device) is reused as-is; otherwise a
// Firebase anonymous guest session is started.
export async function ensureUserSession() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      firebaseConfigError ||
        'Firebase Authentication is not configured, so guest photo uploads are unavailable.'
    );
  }
  const existing = await currentUserWhenReady();
  if (existing) return existing;
  if (!sessionPromise) {
    sessionPromise = signInAnonymously(auth)
      .then((cred) => cred.user)
      .finally(() => {
        sessionPromise = null;
      });
  }
  try {
    return await sessionPromise;
  } catch (err) {
    throw wrapAuthError(err);
  }
}

// Live updates of the current signed-in user (uid or null). Returns the
// unsubscribe function. Never starts a session by itself.
export function subscribeAuthUser(onChange) {
  if (!auth || !isFirebaseConfigured) return () => {};
  return onAuthStateChanged(auth, (user) => onChange(user || null), () => onChange(null));
}

/* ---------------------------------- Upload ---------------------------------- */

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

function fileExtension(file) {
  return String(file.name || '').split('.').pop().toLowerCase();
}

function imageExtension(file) {
  const type = String(file.type || '').toLowerCase();
  if (PHOTO_MIME_EXTENSIONS[type]) return PHOTO_MIME_EXTENSIONS[type];
  const ext = fileExtension(file);
  return ext === 'jpeg' ? 'jpg' : PHOTO_EXTENSIONS.includes(ext) ? ext : 'jpg';
}

function imageContentType(file) {
  const type = String(file.type || '').toLowerCase();
  if (type === 'image/jpg') return 'image/jpeg';
  if (PHOTO_MIME_EXTENSIONS[type]) return type;
  const ext = imageExtension(file);
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

// Uploads ONE image to `wedding-gallery/{uid}/{uniqueFileName}` with progress
// and returns the Storage metadata (URL + path + contentType + size). No
// Firestore document is created here — the RSVP document is the record and is
// written immediately afterwards by RsvpService.submit.
export async function uploadRsvpPhoto(file, options = {}) {
  validateUserPhotoFile(file);
  if (!file) throw codedError('Please choose a photo to upload.', 'photo/empty');
  const firestoreDb = requireDb();
  const bucket = requireStorage();
  const user = await ensureUserSession();
  const { extension, contentType } = photoFileInfo(file);
  const uniqueName = `${Date.now()}-${randomToken(12)}.${extension}`;
  const storagePath = `${RSVP_PHOTO_FOLDER}/${user.uid}/${uniqueName}`;
  const storageRef = ref(bucket, storagePath);
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;

  const imageUrl = await new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, { contentType });
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.min(100, Math.round((snap.bytesTransferred / snap.totalBytes) * 100)));
        }
      },
      (err) => reject(wrapStorageError(err)),
      () => {
        if (onProgress) onProgress(100);
        getDownloadURL(task.snapshot.ref).then(resolve, (err) => reject(wrapStorageError(err)));
      }
    );
  });

  return {
    imageUrl,
    storagePath,
    fileName: String(file.name || uniqueName).slice(0, RSVP_PHOTO_MAX_FILE_NAME_LENGTH),
    contentType,
    size: Math.round(Number(file.size) || 0),
  };
}

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      firebaseConfigError ||
        'Firebase Firestore is not configured. Add your VITE_FIREBASE_* values to .env.local (and Vercel env vars).'
    );
  }
  return db;
}

function requireStorage() {
  if (!isFirebaseConfigured || !storage) {
    throw new Error(
      firebaseConfigError ||
        'Firebase Storage is not configured (VITE_FIREBASE_STORAGE_BUCKET is missing), so photos cannot be uploaded.'
    );
  }
  return storage;
}

// Best-effort removal of an RSVP photo file (used when the RSVP write fails so
// an orphaned file is not left behind). Missing files are ignored.
export async function removeRsvpPhotoFile(storagePath) {
  if (!storagePath) return;
  const bucket = requireStorage();
  try {
    await deleteObject(ref(bucket, String(storagePath)));
  } catch (err) {
    if (!err || err.code !== 'storage/object-not-found') throw wrapStorageError(err, 'Could not remove the photo file.');
  }
}
