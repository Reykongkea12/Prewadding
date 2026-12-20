import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

/* ============================================================================
   Firebase configuration (project: prewaddingkh)

   Vite only exposes variables prefixed with VITE_, and it INLINES them into
   the JavaScript bundle at BUILD time (`import.meta.env` is replaced by a
   literal object). Changing a variable in Vercel therefore has no effect on an
   existing deployment — a NEW build/redeploy is required.

   Every value is read with a static `import.meta.env.VITE_*` access so Vite
   can always inline it. `clean()` removes pasted whitespace and accidental
   wrapping quotes (e.g. "AIza..." or 'AIza...').
   ========================================================================== */
const clean = (value) =>
  String(value ?? '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .trim();

export const firebaseConfig = {
  apiKey: clean(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: clean(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: clean(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: clean(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: clean(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: clean(import.meta.env.VITE_FIREBASE_APP_ID),
  measurementId: clean(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID) || undefined,
};

// Real Firebase web API keys start with "AIza". Placeholder values in
// .env.local (e.g. "demo-api-key") must NOT switch the app to Firebase mode.
export const missingFirebaseEnvVars = [];
if (!firebaseConfig.apiKey.startsWith('AIza')) missingFirebaseEnvVars.push('VITE_FIREBASE_API_KEY');
if (!firebaseConfig.authDomain) missingFirebaseEnvVars.push('VITE_FIREBASE_AUTH_DOMAIN');
if (!firebaseConfig.projectId) missingFirebaseEnvVars.push('VITE_FIREBASE_PROJECT_ID');
if (!firebaseConfig.storageBucket) missingFirebaseEnvVars.push('VITE_FIREBASE_STORAGE_BUCKET');
if (!firebaseConfig.messagingSenderId) missingFirebaseEnvVars.push('VITE_FIREBASE_MESSAGING_SENDER_ID');
if (!firebaseConfig.appId) missingFirebaseEnvVars.push('VITE_FIREBASE_APP_ID');

export const isFirebaseConfigured = missingFirebaseEnvVars.length === 0;

export const ENV_SETUP_HELP =
  'Copy the values from Firebase Console → Project settings → Your apps → Web app ' +
  '(firebaseConfig), add them in Vercel → Project → Settings → Environment Variables for ' +
  'BOTH Production and Preview, then trigger a NEW deployment (Redeploy). Vite inlines ' +
  'these values at build time, so promoting an old build — or saving the variables without ' +
  'rebuilding — keeps the old bundle. Locally, put the same keys in .env.local and restart ' +
  '`npm run dev`.';

export const firebaseConfigError = isFirebaseConfigured
  ? ''
  : `Firebase is not configured in this build. Missing or invalid environment variable(s): ${missingFirebaseEnvVars.join(', ')}. ${ENV_SETUP_HELP}`;

/* ----------------------------------------------------------------------------
   Admin identity

   Admin user's Firebase Auth UID (Firebase Console → Authentication → Users).
   REQUIRED — there is deliberately no hardcoded fallback, so a deployed build
   can never silently rely on a stale UID baked into the source. The value must
   match the isAdmin() check in firestore.rules and storage.rules. The UID —
   never the email — is what grants admin access, and the actual enforcement
   happens in those security rules (server side) plus AuthContext.
   -------------------------------------------------------------------------- */
export const ADMIN_UID = clean(import.meta.env.VITE_ADMIN_UID);

export const missingAdminEnvVars = [...missingFirebaseEnvVars];
if (!ADMIN_UID) missingAdminEnvVars.push('VITE_ADMIN_UID');

// Admin sign-in needs BOTH the Firebase web config AND the admin UID.
export const isAdminAuthConfigured = isFirebaseConfigured && Boolean(ADMIN_UID);

export const adminConfigError = isAdminAuthConfigured
  ? ''
  : `Admin sign-in is not configured in this build. Missing environment variable(s): ${missingAdminEnvVars.join(', ')}. ${ENV_SETUP_HELP}`;

// Diagnostics for debugging a deployment: variable NAMES only — never values.
export const firebaseEnvStatus = {
  firebaseConfigured: isFirebaseConfigured,
  adminAuthConfigured: isAdminAuthConfigured,
  projectId: firebaseConfig.projectId || '(missing)',
  missing: missingAdminEnvVars,
};

if (!isFirebaseConfigured) {
  console.error(`[firebase] ${firebaseConfigError}`);
} else if (!ADMIN_UID) {
  console.error(`[firebase] ${adminConfigError}`);
}

let app = null;
let auth = null;
let db = null;
let storage = null;
let analytics = null;

if (isFirebaseConfigured) {
  // Initialize exactly once, even under HMR / StrictMode double evaluation.
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = firebaseConfig.storageBucket ? getStorage(app) : null;

  // Analytics is optional: load it lazily only when a measurement ID is
  // configured AND the browser supports it. Failures are ignored so
  // analytics can never break the invitation site.
  if (firebaseConfig.measurementId) {
    import('firebase/analytics')
      .then(async ({ getAnalytics, isSupported }) => {
        if (await isSupported()) analytics = getAnalytics(app);
      })
      .catch(() => {
        analytics = null;
      });
  }
}

export { app, auth, db, storage, analytics };
