import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

import {
  ADMIN_UID,
  adminConfigError,
  auth,
  firebaseConfigError,
  isFirebaseConfigured,
} from '../lib/firebase';

const SESSION_KEY = 'khmer_wedding_admin_session';

// ── Demo mode (LOCAL ONLY, when Firebase keys are not configured) ──────────
// The password itself is never stored in this file — only its SHA-256 hash.
// Change it by setting VITE_ADMIN_PASSWORD_HASH on Vercel (see .env.example).
// Demo mode protects nothing on a public server: anyone who knows the demo
// password can sign in. Always configure Firebase for the live site.
const DEMO_USER = 'admin';
const DEMO_PASS_HASH =
  (import.meta.env.VITE_ADMIN_PASSWORD_HASH || '').trim().toLowerCase() ||
  '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9'; // sha256 of the local demo password

const AuthContext = createContext(null);

async function sha256Hex(text) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const readDemoSession = () => {
  try {
    return localStorage.getItem(SESSION_KEY) === 'true';
  } catch {
    return false;
  }
};

function firebaseAuthErrorMessage(err) {
  const code = err && err.code ? String(err.code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled in Firebase Authentication.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled. Enable it in Firebase Console → Authentication → Sign-in method.';
    case 'auth/missing-password':
      return 'Please enter your password.';
    case 'auth/invalid-api-key':
      return 'Firebase rejected the API key in this build. Check VITE_FIREBASE_API_KEY in Vercel Environment Variables and redeploy.';
    case 'auth/configuration-not-found':
      return 'Firebase Authentication is not set up for this project. Open Firebase Console → Authentication → Get started, enable Email/Password, then try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Firebase Authentication. Add it in Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/internal-error':
      return 'Firebase Authentication returned an internal error. Please try again in a moment.';
    default:
      return 'Sign in failed. Please check the Firebase Auth setup and try again.';
  }
}

// Production mode (Firebase configured): real email + password authentication
// via Firebase Auth. Passwords are verified by Google's servers and never
// exist in frontend code. Authorization is by UID only: a signed-in user is
// the admin ONLY when user.uid === ADMIN_UID (VITE_ADMIN_UID). Any other
// Firebase account (anonymous guest sessions included) is never treated as the
// admin; guest photo uploads rely on Firebase anonymous sign-in, so anonymous
// sessions are left alone instead of being signed out.
//
// The local demo login is a development helper only and is disabled in
// production builds, so a deployment that is missing the Firebase env vars
// can never be entered with the built-in demo password.
export function AuthProvider({ children }) {
  // Firebase mode needs the web config; admin sign-in additionally needs the
  // admin UID (VITE_ADMIN_UID) — without it nobody could be authorised.
  const firebaseMode = isFirebaseConfigured && Boolean(auth);
  const adminSignInReady = firebaseMode && Boolean(ADMIN_UID);
  const demoMode = !firebaseMode && !import.meta.env.PROD;
  const authMode = adminSignInReady ? 'firebase' : demoMode ? 'demo' : 'disabled';
  const configError = authMode === 'disabled' ? adminConfigError : '';
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    demoMode ? readDemoSession() : false
  );
  const [loading, setLoading] = useState(adminSignInReady);

  useEffect(() => {
    if (!firebaseMode) return undefined;
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        const allowed = Boolean(user) && Boolean(ADMIN_UID) && user.uid === ADMIN_UID;
        // A signed-in Firebase account that is not the admin UID must never
        // keep a session (e.g. a different account on a shared device).
        // Anonymous sessions are the exception: guests use them for photo
        // uploads and they never grant admin access.
        if (user && !allowed && !user.isAnonymous) {
          signOut(auth).catch(() => {});
        }
        setIsAuthenticated(allowed);
        setLoading(false);
      },
      (err) => {
        // The stored session could not be resolved (bad API key, blocked
        // network, …). Never leave the dashboard stuck on "Loading…".
        console.error('[firebase] Could not resolve the admin auth state:', err && err.code ? err.code : err);
        setIsAuthenticated(false);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [firebaseMode]);

  const login = useCallback(
    async (username, password) => {
      if (firebaseMode) {
        if (!ADMIN_UID) {
          throw new Error(
            adminConfigError || 'Admin access is not configured for this build.'
          );
        }
        const email = String(username || '').trim().toLowerCase();
        if (!email) {
          throw new Error('Please enter your admin email address.');
        }
        if (!email.includes('@')) {
          throw new Error('Please enter a valid email address.');
        }
        if (!password) {
          throw new Error('Please enter your password.');
        }
        try {
          // Keep the admin signed in across refreshes/restarts (the web SDK
          // default — set explicitly so it cannot drift).
          await setPersistence(auth, browserLocalPersistence);
          await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
          throw new Error(firebaseAuthErrorMessage(err));
        }
        // Any other Firebase account is rejected: only the admin UID
        // (VITE_ADMIN_UID) may enter the dashboard. The Firestore/Storage
        // rules enforce the same UID server-side.
        const user = auth.currentUser;
        if (!user || user.uid !== ADMIN_UID) {
          await signOut(auth).catch(() => {});
          setIsAuthenticated(false);
          throw new Error('This account is not authorized as the wedding admin.');
        }
        setIsAuthenticated(true);
        return;
      }

      if (!demoMode) {
        throw new Error(
          adminConfigError ||
            firebaseConfigError ||
            'Firebase Authentication is not configured, so admin sign-in is disabled on this deployment.'
        );
      }

      // Local demo login (development only).
      const hash = await sha256Hex(String(password || ''));
      if (String(username || '').trim() !== DEMO_USER || hash !== DEMO_PASS_HASH) {
        throw new Error('Incorrect username or password.');
      }
      try {
        localStorage.setItem(SESSION_KEY, 'true');
      } catch {
        throw new Error('Browser storage is unavailable. Please enable localStorage and try again.');
      }
      setIsAuthenticated(true);
    },
    [firebaseMode, demoMode]
  );

  const logout = useCallback(async () => {
    if (firebaseMode) {
      try {
        await signOut(auth);
      } catch {
        /* ignore */
      }
    }
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    setIsAuthenticated(false);
  }, [firebaseMode]);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        loading,
        login,
        logout,
        firebaseMode,
        authMode,
        configError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
