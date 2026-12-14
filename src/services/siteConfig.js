import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

import { COUPLE_CONFIG } from '../data/coupleConfig';
import { db, storage, isFirebaseConfigured } from '../lib/firebase';

// v2: wedding date changed to Feb 12, 2027 — discard any stale v1 local
// override so the new built-in date in coupleConfig.js always applies.
export const SITE_CONFIG_STORAGE_KEY = 'khmer_wedding_site_config_v2';
const SETTINGS_DOC = () => doc(db, 'settings', 'site');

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

// Current effective config (defaults + saved overrides), safe to edit in Admin.
export function getEditableConfig() {
  mergeInto(COUPLE_CONFIG, {}); // no-op, keeps object stable
  return pickEditable(COUPLE_CONFIG);
}

export function getDefaultConfig() {
  return pickEditable(DEFAULTS);
}

function readLocalConfig() {
  try {
    return JSON.parse(localStorage.getItem(SITE_CONFIG_STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
}

function writeLocalConfig(config) {
  try {
    localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    throw new Error(
      'Could not save in this browser (storage may be full). Connect Firebase to save permanently.'
    );
  }
}

// Load once at app start: Firestore (settings/site) when Firebase is
// configured, otherwise the localStorage copy, otherwise built-in defaults.
export async function loadSiteConfig() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(SETTINGS_DOC());
      if (snap.exists()) {
        applyConfig(snap.data());
        return COUPLE_CONFIG;
      }
    } catch (err) {
      console.warn('Could not load wedding content from Firebase, using defaults:', err);
    }
  }
  const local = readLocalConfig();
  if (local) applyConfig(local);
  return COUPLE_CONFIG;
}

export async function saveSiteConfig(config) {
  const clean = pickEditable(config);
  if (isFirebaseConfigured && db) {
    await setDoc(SETTINGS_DOC(), { ...clean, updatedAt: serverTimestamp() }, { merge: true });
  } else {
    writeLocalConfig(clean);
  }
  applyConfig(clean);
  return COUPLE_CONFIG;
}

export async function resetSiteConfig() {
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(SETTINGS_DOC());
    } catch (err) {
      console.warn('Could not delete Firebase wedding content:', err);
    }
  }
  try {
    localStorage.removeItem(SITE_CONFIG_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  // Restore built-in defaults onto the shared object.
  EDITABLE_KEYS.forEach((key) => {
    COUPLE_CONFIG[key] = deepClone(DEFAULTS[key]);
  });
  return COUPLE_CONFIG;
}

/* ------------------------------ Image upload ------------------------------ */

const safeFileName = (name) =>
  String(name || 'image')
    .replace(/[^\w.\-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .toLowerCase();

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
// device). In demo mode it returns a compressed data URL kept in this browser.
export async function uploadWeddingImage(file, folder = 'photos') {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG or WebP).');
  }
  const isQr = folder === 'qr';
  if (isFirebaseConfigured && storage) {
    const path = `wedding/${folder}/${Date.now()}-${safeFileName(file.name)}`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, file, { contentType: file.type });
    return getDownloadURL(storageRef);
  }
  return fileToDataUrl(file, { lossless: isQr });
}

export const usingFirebaseStorage = () => Boolean(isFirebaseConfigured && storage);
