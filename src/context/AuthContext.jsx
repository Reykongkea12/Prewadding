import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';

import { auth, isFirebaseConfigured, ADMIN_EMAIL } from '../lib/firebase';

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

// Production mode (Firebase configured): real email + password authentication
// via Firebase Auth. Passwords are verified by Google's servers and never
// exist in frontend code. Only the VITE_ADMIN_EMAIL account may enter Admin.
export function AuthProvider({ children }) {
  const firebaseMode = isFirebaseConfigured && Boolean(auth);
  const [isAuthenticated, setIsAuthenticated] = useState(() => (firebaseMode ? false : readDemoSession()));
  const [loading, setLoading] = useState(firebaseMode);

  useEffect(() => {
    if (!firebaseMode) return undefined;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const allowed =
        Boolean(user) && (!ADMIN_EMAIL || (user.email || '').toLowerCase() === ADMIN_EMAIL);
      setIsAuthenticated(allowed);
      setLoading(false);
    });
    return unsubscribe;
  }, [firebaseMode]);

  const login = useCallback(
    async (username, password) => {
      if (firebaseMode) {
        const email = String(username || '').trim().toLowerCase();
        if (!email.includes('@')) {
          throw new Error('Please enter the admin email address.');
        }
        if (ADMIN_EMAIL && email !== ADMIN_EMAIL) {
          throw new Error('This email is not the wedding admin account.');
        }
        try {
          await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
          if (err && err.code === 'auth/invalid-credential') {
            throw new Error('Incorrect email or password.');
          }
          throw new Error('Sign in failed. Please check the Firebase Auth setup and try again.');
        }
        setIsAuthenticated(true);
        return;
      }

      // Local demo login.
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
    [firebaseMode]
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
      value={{ isAuthenticated, loading, login, logout, firebaseMode, authMode: firebaseMode ? 'firebase' : 'demo' }}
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
