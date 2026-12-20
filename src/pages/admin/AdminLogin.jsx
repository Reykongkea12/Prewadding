import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import { Lock, Loader2 } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { KhmerLotusMotif, KbachCornerOrnament } from '../../components/ornaments/KhmerOrnaments';

export default function AdminLogin() {
  const { isAuthenticated, login, firebaseMode, authMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const redirectTo =
    location.state?.from?.startsWith('/admin') && location.state.from !== '/admin/login'
      ? location.state.from
      : '/admin';

  if (isAuthenticated) return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(username, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
      setBusy(false);
    }
  };

  const inputClass =
    'w-full border border-[#D5B77A]/70 bg-white px-4 py-3 text-sm text-[#34291F] focus:border-[#8C6B43] focus:outline-none';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#2A2018] px-4 py-10 font-sans">
      <div className="relative w-full max-w-md border border-[#D5B77A] bg-[#F8F4EC] p-8 shadow-2xl sm:p-10">
        <KbachCornerOrnament className="absolute left-2 top-2 h-10 w-10 text-[#D5B77A]" />
        <KbachCornerOrnament className="absolute right-2 top-2 h-10 w-10 rotate-90 text-[#D5B77A]" />
        <KbachCornerOrnament className="absolute bottom-2 left-2 h-10 w-10 -rotate-90 text-[#D5B77A]" />
        <KbachCornerOrnament className="absolute bottom-2 right-2 h-10 w-10 rotate-180 text-[#D5B77A]" />

        <div className="text-center">
          <KhmerLotusMotif className="mx-auto mb-3 h-8 w-12 text-[#8C6B43]" />
          <h1 className="font-serif text-2xl text-[#34291F]">Admin Sign In</h1>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[#8C6B43]">Wedding Dashboard</p>
        </div>

        {authMode === 'disabled' ? (
          <p role="alert" className="mt-8 border border-red-300 bg-red-50 px-3 py-3 text-xs leading-relaxed text-red-800">
            Admin sign-in is disabled on this deployment because the Firebase environment variables
            (VITE_FIREBASE_* and VITE_ADMIN_UID) are missing. Add them in Vercel → Project →
            Settings → Environment Variables and redeploy.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            <div>
              <label htmlFor="username" className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-[#8C6B43]">
                {firebaseMode ? 'Admin Email' : 'Username'}
              </label>
              <input
                id="username"
                type={firebaseMode ? 'email' : 'text'}
                placeholder={firebaseMode ? 'admin@example.com' : ''}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={inputClass}
                autoComplete="username"
                autoFocus
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-[#8C6B43]">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                autoComplete="current-password"
              />
            </div>

            {error && (
              <p role="alert" className="border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 border border-[#D5B77A] bg-[#34291F] py-3.5 text-xs uppercase tracking-[0.2em] text-[#F8F4EC] transition-colors hover:bg-[#8C6B43] disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4 text-[#D5B77A]" />}
              Sign in
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs leading-relaxed text-[#34291F]/60">
          {authMode === 'firebase'
            ? 'Sign in with the admin email created in Firebase Authentication. Only the configured admin account (UID) is allowed into the dashboard.'
            : authMode === 'demo'
              ? 'Local demo mode (this browser only). Add Firebase keys in Vercel Environment Variables for secure, permanent admin login.'
              : 'Firebase Authentication is not configured for this build.'}
        </p>

        <p className="mt-6 text-center text-xs">
          <Link to="/" className="text-[#8C6B43] underline-offset-2 hover:underline">
            ← Back to wedding site
          </Link>
        </p>
      </div>
    </div>
  );
}
