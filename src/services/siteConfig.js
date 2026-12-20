import { doc, getDoc, setDoc, deleteDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

import { COUPLE_CONFIG } from '../data/coupleConfig';
import { db, storage, isFirebaseConfigured } from '../lib/firebase';

// Wedding content lives in Firestore — it is never kept in browser
// localStorage, so it is the same on every device.
//   settings/site : single document read by the public site (legacy + primary)
//   weddingSettings/{weddingInfo|abaKhqr|giftSettings|websiteConfig} : split
//                   mirrors written together with settings/site on every save.
const SETTINGS_DOC = () => doc(db, 'settings', 'site');

export const WEDDING_SETTINGS_COLLECTION = 'weddingSettings';
export const WEDDING_SETTINGS_DOC_IDS = ['weddingInfo', 'abaKhqr', 'giftSettings', 'websiteConfig'];

const deepClone = (value) => JSON.parse(JSON.stringify(value ?? {}));

// Snapshot of the built-in defaults (src/data/coupleConfig.js) at first load.
const DEFAULTS = deepClone(COUPLE_CONFIG);

// Only these top-level keys can be overridden by the Admin "Wedding Content"
// page. Everything else in coupleConfig.js stays exactly as authored.
const EDITABLE_KEYS = [
  'monogram',
  'groom',
  'bride',
  'weddingDateISO',
  'weddingDateDisplay',
  'heroSubtitle',
  'heroImage',
  'venue',
  'gift',
  'musicUrl',
  'musicTitle',
  'story',
  'schedule',
  'gallery',
];

const isPlainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Vite serves public/ at the site root, so "/public/img/x.png" 404s on
// Vercel/Linux. Normalize any saved Admin config (older saves may contain
// /public/... paths) to the correct root-relative URL before applying it.
function normalizeImageUrl(url) {
  if (typeof url !== 'string') return url;
  return url.startsWith('/public/') ? url.slice('/public'.length) : url;
}

function normalizeSavedConfig(saved) {
  if (!saved || typeof saved !== 'object') return saved;
  const clean = { ...saved };
  if (typeof clean.heroImage === 'string') clean.heroImage = normalizeImageUrl(clean.heroImage);
  if (isPlainObject(clean.gift) && typeof clean.gift.qrImage === 'string') {
    clean.gift = { ...clean.gift, qrImage: normalizeImageUrl(clean.gift.qrImage) };
  }
  if (Array.isArray(clean.gallery)) {
    clean.gallery = clean.gallery.map((item) =>
      item && typeof item.url === 'string' ? { ...item, url: normalizeImageUrl(item.url) } : item
    );
  }
  if (Array.isArray(clean.story)) {
    clean.story = clean.story.map((item) =>
      item && typeof item.image === 'string' ? { ...item, image: normalizeImageUrl(item.image) } : item
    );
  }
  return clean;
}

function mergeInto(target, saved) {
  saved = normalizeSavedConfig(saved);
  if (!saved || typeof saved !== 'object') return target;
  EDITABLE_KEYS.forEach((key) => {
    if (!(key in saved) || saved[key] === undefined) return;
    const value = saved[key];
    if (Array.isArray(value)) {
      if (value.length > 0) target[key] = value;
    } else if (isPlainObject(value) && isPlainObject(target[key])) {
      target[key] = { ...target[key], ...value };
    } else {
      target[key] = value;
    }
  });
  return target;
}

// Apply saved overrides onto the shared COUPLE_CONFIG object. Public
// components read COUPLE_CONFIG at render time, so this is all they need.
export function applyConfig(saved) {
  return mergeInto(COUPLE_CONFIG, saved);
}

function pickEditable(source) {
  const out = {};
  EDITABLE_KEYS.forEach((key) => {
    if (source && key in source) out[key] = deepClone(source[key]);
  });
  return out;
}

// Builds the four weddingSettings mirror documents from the editable config.
function buildSettingsMirrors(config) {
  const gift = isPlainObject(config.gift) ? config.gift : {};
  return {
    weddingInfo: {
      groom: config.groom || {},
      bride: config.bride || {},
      weddingDateISO: config.weddingDateISO || '',
      weddingDateDisplay: config.weddingDateDisplay || {},
      venue: config.venue || {},
      heroSubtitle: config.heroSubtitle || {},
    },
    abaKhqr: {
      qrImage: gift.qrImage || '',
      accountName: gift.accountName || '',
      bankName: gift.bankName || '',
      accountNumber: gift.accountNumber || '',
      abaPayLink: gift.abaPayLink || '',
    },
    giftSettings: {
      enabled: true,
      currencyOptions: ['USD', 'KHR'],
      qrImage: gift.qrImage || '',
      instructions: gift.note || gift.instructions || '',
    },
    websiteConfig: {
      monogram: config.monogram || {},
      heroSubtitle: config.heroSubtitle || {},
      heroImage: config.heroImage || '',
      musicUrl: config.musicUrl || '',
      musicTitle: config.musicTitle || {},
      story: config.story || [],
      schedule: config.schedule || [],
      gallery: config.gallery || [],
    },
  };
}

// Rebuilds an editable config from the weddingSettings mirror documents when
// settings/site does not exist yet (e.g. seeded from the Firebase Console).
async function loadSettingsMirror() {
  const [infoSnap, qrSnap, websiteSnap] = await Promise.all(
    ['weddingInfo', 'abaKhqr', 'websiteConfig'].map((id) =>
      getDoc(doc(db, WEDDING_SETTINGS_COLLECTION, id))
    )
  );
  if (!infoSnap.exists() && !qrSnap.exists() && !websiteSnap.exists()) return null;
  const merged = {};
  if (infoSnap.exists()) {
    const d = infoSnap.data();
    ['groom', 'bride', 'weddingDateISO', 'weddingDateDisplay', 'venue', 'heroSubtitle'].forEach((key) => {
      if (d[key] !== undefined) merged[key] = d[key];
    });
  }
  if (websiteSnap.exists()) {
    const d = websiteSnap.data();
    ['monogram', 'heroSubtitle', 'heroImage', 'musicUrl', 'musicTitle', 'story', 'schedule', 'gallery'].forEach(
      (key) => {
        if (d[key] !== undefined) merged[key] = d[key];
      }
    );
  }
  if (qrSnap.exists()) {
    const d = qrSnap.data();
    merged.gift = {
      accountName: d.accountName || '',
      bankName: d.bankName || '',
      accountNumber: d.accountNumber || '',
      abaPayLink: d.abaPayLink || '',
      qrImage: d.qrImage || '',
    };
  }
  return merged;
}

// Current effective config (defaults + saved overrides), safe to edit in Admin.
export function getEditableConfig() {
  mergeInto(COUPLE_CONFIG, {}); // no-op, keeps object stable
  return pickEditable(COUPLE_CONFIG);
}

export function getDefaultConfig() {
  return pickEditable(DEFAULTS);
}

// Load once at app start: Firestore (settings/site) when Firebase is
// configured, otherwise the built-in defaults. Content is never kept in
// browser localStorage, so it is the same on every device.
export async function loadSiteConfig() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(SETTINGS_DOC());
      if (snap.exists()) {
        applyConfig(snap.data());
        return COUPLE_CONFIG;
      }
      const mirror = await loadSettingsMirror();
      if (mirror) {
        applyConfig(mirror);
        return COUPLE_CONFIG;
      }
    } catch (err) {
      console.warn('Could not load wedding content from Firebase, using defaults:', err);
    }
  }
  return COUPLE_CONFIG;
}

export async function saveSiteConfig(config) {
  const clean = pickEditable(config);
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured — wedding content cannot be saved yet.');
  }
  const mirrors = buildSettingsMirrors(clean);
  const batch = writeBatch(db);
  batch.set(SETTINGS_DOC(), { ...clean, updatedAt: serverTimestamp() }, { merge: true });
  Object.entries(mirrors).forEach(([id, data]) => {
    batch.set(
      doc(db, WEDDING_SETTINGS_COLLECTION, id),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
  });
  try {
    await batch.commit();
  } catch (err) {
    if (err && err.code === 'permission-denied') {
      // Compatibility with older rules that only allow settings/{docId}:
      // keep the primary document saved, and warn that mirrors are stale.
      await setDoc(SETTINGS_DOC(), { ...clean, updatedAt: serverTimestamp() }, { merge: true });
      console.warn(
        'weddingSettings mirror documents were not written (permission denied). ' +
          'Publish the latest firestore.rules (Firebase Console → Firestore Database → Rules → Publish).',
        err
      );
    } else {
      throw err;
    }
  }
  applyConfig(clean);
  return COUPLE_CONFIG;
}

export async function resetSiteConfig() {
  if (isFirebaseConfigured && db) {
    const docs = [
      SETTINGS_DOC(),
      ...WEDDING_SETTINGS_DOC_IDS.map((id) => doc(db, WEDDING_SETTINGS_COLLECTION, id)),
    ];
    await Promise.all(
      docs.map((refDoc) =>
        deleteDoc(refDoc).catch((err) => {
          console.warn('Could not delete Firebase wedding content:', err);
        })
      )
    );
  }
  // Restore built-in defaults onto the shared object.
  EDITABLE_KEYS.forEach((key) => {
    COUPLE_CONFIG[key] = deepClone(DEFAULTS[key]);
  });
  return COUPLE_CONFIG;
}

/* ------------------------------ Image upload ------------------------------ */

export const MAX_WEDDING_IMAGE_BYTES = 5 * 1024 * 1024;
export const WEDDING_IMAGE_ACCEPT = 'image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

// MIME type -> stored extension. Only these formats are accepted by
// storage.rules (image/jpeg, image/png, image/webp) and by the upload code.
const IMAGE_MIME_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

// QR codes are stored in wedding/gift/ (the folder expected by the gift card);
// all other content keeps its existing folder name (hero, gallery, story, photos).
const STORAGE_FOLDER_ALIASES = { qr: 'gift' };
const STORAGE_FOLDERS = ['photos', 'hero', 'gallery', 'story', 'gift'];

function randomToken(length = 10) {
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
  if (IMAGE_MIME_EXTENSIONS[type]) return IMAGE_MIME_EXTENSIONS[type];
  const ext = fileExtension(file);
  return ext === 'jpeg' ? 'jpg' : IMAGE_EXTENSIONS.includes(ext) ? ext : 'jpg';
}

function imageContentType(file) {
  const type = String(file.type || '').toLowerCase();
  if (type === 'image/jpg') return 'image/jpeg';
  if (IMAGE_MIME_EXTENSIONS[type]) return type;
  const ext = imageExtension(file);
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

// Throws a clear error before anything is uploaded when the file is empty,
// not an accepted image type, or larger than 5 MB (matches storage.rules).
export function validateWeddingImage(file) {
  if (!file) throw new Error('Please choose an image file (JPG, PNG or WebP).');
  const size = Number(file.size) || 0;
  if (size <= 0) throw new Error('The selected image file is empty. Please choose another image.');
  const type = String(file.type || '').toLowerCase();
  const ext = fileExtension(file);
  if (type ? !IMAGE_MIME_EXTENSIONS[type] : !IMAGE_EXTENSIONS.includes(ext)) {
    throw new Error('Please choose a JPG, PNG or WebP image file.');
  }
  if (size > MAX_WEDDING_IMAGE_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }
  return file;
}

function storageFolderFor(folder) {
  const mapped = STORAGE_FOLDER_ALIASES[folder] || folder;
  return STORAGE_FOLDERS.includes(mapped) ? mapped : 'photos';
}

// Shrink a photo with canvas before storing it as a data URL (demo mode).
// QR codes must stay lossless PNG and small, so they skip recompression.
function fileToDataUrl(file, { lossless = false } = {}) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const maxSide = lossless ? 900 : 1400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        if (lossless && scale === 1 && file.size < 1500 * 1024) {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(lossless ? 'image/png' : 'image/jpeg', 0.82));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read this image file.'));
    };
    img.src = url;
  });
}

// Uploads to Firebase Storage when configured (permanent, visible on every
// device). When Firebase is not configured it compresses the image and
// returns a data URL for preview only.
export async function uploadWeddingImage(file, folder = 'photos') {
  validateWeddingImage(file);
  const isQr = folder === 'qr';
  if (isFirebaseConfigured && storage) {
    const storageFolder = storageFolderFor(folder);
    const uniqueName = `${Date.now()}-${randomToken(10)}.${imageExtension(file)}`;
    const path = `wedding/${storageFolder}/${uniqueName}`;
    const storageRef = ref(storage, path);
    try {
      await uploadBytes(storageRef, file, { contentType: imageContentType(file) });
      return await getDownloadURL(storageRef);
    } catch (err) {
      if (err && err.code === 'storage/unauthorized') {
        throw new Error(
          'Image upload was denied. Publish the latest storage.rules ' +
            '(Firebase Console → Storage → Rules → Publish) and check the file type and 5 MB size limit.'
        );
      }
      if (err && err.code === 'storage/canceled') {
        throw new Error('Image upload was cancelled. Please try again.');
      }
      throw new Error(
        `Could not upload the image${err && err.code ? ` (${err.code})` : ''}. ` +
          'Make sure Firebase Storage is enabled (Firebase Console → Storage → Get started) ' +
          'and the latest storage.rules are published, then try again.'
      );
    }
  }
  return fileToDataUrl(file, { lossless: isQr });
}

export const usingFirebaseStorage = () => Boolean(isFirebaseConfigured && storage);
