import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const env = (name) => String(import.meta.env[name] || '').trim();

const firebaseConfig = {
  apiKey: env('VITE_FIREBASE_API_KEY'),
  authDomain: env('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: env('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: env('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: env('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: env('VITE_FIREBASE_APP_ID'),
  measurementId: env('VITE_FIREBASE_MEASUREMENT_ID') || undefined,
};

// Real Firebase web API keys start with "AIza". Placeholder values in
// .env.local (e.g. "demo-api-key") must NOT switch the app to Firebase mode.
export const missingFirebaseEnvVars = [];
if (!firebaseConfig.apiKey.startsWith('AIza')) missingFirebaseEnvVars.push('VITE_FIREBASE_API_KEY');
if (!firebaseConfig.authDomain) missingFirebaseEnvVars.push('VITE_FIREBASE_AUTH_DOMAIN');
if (!firebaseConfig.projectId) missingFirebaseEnvVars.push('VITE_FIREBASE_PROJECT_ID');
if (!firebaseConfig.appId) missingFirebaseEnvVars.push('VITE_FIREBASE_APP_ID');

export const isFirebaseConfigured = missingFirebaseEnvVars.length === 0;

export const firebaseConfigError = isFirebaseConfigured
  ? ''
  : 'Firebase Firestore is not configured. Missing or invalid environment variable(s): ' +
    missingFirebaseEnvVars.join(', ') +
    '. Add the real VITE_FIREBASE_* values to .env.local (and the same keys in Vercel ' +
    '→ Project → Settings → Environment Variables), then restart/redeploy. ' +
    'Copy them from Firebase Console → Project settings → Your apps → Web app.';

if (!isFirebaseConfigured) {
  console.error(`[firebase] ${firebaseConfigError}`);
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

// Admin user's UID (Firebase Authentication > Users, project "prewaddingkh").
// It can be set with VITE_ADMIN_UID; the fallback is the admin UID of the
// prewaddingkh project and MUST match the isAdmin() check in firestore.rules
// and storage.rules. The UID — never the email — is what grants admin access.
export const ADMIN_UID = (env('VITE_ADMIN_UID') || 'thaehEVFolXeXkyfRytXmLYpcli2').trim();
