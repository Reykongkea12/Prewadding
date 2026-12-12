import React, { createContext, useContext, useState, useCallback } from 'react';

const SESSION_KEY = 'khmer_wedding_admin_session';
const DEMO_USER = 'admin';
const DEMO_PASS = 'admin123';

const AuthContext = createContext(null);

const readSession = () => {
  try {
    return localStorage.getItem(SESSION_KEY) === 'true';
  } catch {
    return false;
  }
};

// Local demo login only: admin / admin123, session flag kept in localStorage.
export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(readSession);

  const login = useCallback(async (username, password) => {
    if (String(username || '').trim() !== DEMO_USER || password !== DEMO_PASS) {
      throw new Error('Incorrect username or password.');
    }
    try {
      localStorage.setItem(SESSION_KEY, 'true');
    } catch {
      throw new Error('Browser storage is unavailable. Please enable localStorage and try again.');
    }
    setIsAuthenticated(true);
  }, []);

  const logout = useCallback(async () => {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    setIsAuthenticated(false);
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
