import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';

import PageHeader from '../../components/admin/PageHeader';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import Toast, { useToast } from '../../components/admin/Toast';
import { useAuth } from '../../context/AuthContext';
import { clearAllGuests } from '../../services/guestStorage';
import { isFirebaseConfigured } from '../../lib/firebase';
import { getBaseUrl, setBaseUrl } from '../../lib/utils';

export default function AdminSettings() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { toast, show } = useToast();
  const [baseUrl, setBase] = useState(getBaseUrl());
  const [confirmClear, setConfirmClear] = useState(false);

  const saveBaseUrl = (e) => {
    e.preventDefault();
    const value = baseUrl.trim().replace(/\/+$/, '');
    if (value && !/^https?:\/\/.+/i.test(value)) {
      show('Enter a full URL starting with http:// or https://', 'error');
      return;
    }
    setBaseUrl(value === window.location.origin ? '' : value);
    setBase(getBaseUrl());
    show('Invitation link address saved');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const handleClearAll = () => {
    try {
      clearAllGuests();
      show('All guests, RSVPs and wishes were deleted from this browser.');
    } catch (err) {
      show(err.message || 'Could not clear the stored data.', 'error');
    } finally {
      setConfirmClear(false);
    }
  };

  const card = 'border border-[#D5B77A]/60 bg-white p-6';
  const label = 'mb-1 text-[11px] uppercase tracking-[0.18em] text-[#8C6B43]';

  return (
    <>
      <PageHeader title="Settings" subtitle="Invitation links, connection status and your session." />

      <div className="space-y-6">
        <form onSubmit={saveBaseUrl} className={card}>
          <h2 className="mb-1 font-serif text-lg">Invitation link address</h2>
          <p className="mb-4 text-sm text-[#34291F]/70">
            Links look like <code className="bg-[#F1E9DA] px-1">{getBaseUrl()}/invitation/ABC123…</code>. When your
            site is live, enter its public address so copied and shared links work for guests.
          </p>
          <input
            type="url"
            value={baseUrl}
            onChange={(e) => setBase(e.target.value)}
            aria-label="Invitation link base URL"
            placeholder="https://your-wedding-site.com"
            className="w-full max-w-lg border border-[#D5B77A]/70 bg-white px-4 py-3 text-sm focus:border-[#8C6B43] focus:outline-none"
          />
          <div>
            <button
              type="submit"
              className="mt-4 border border-[#D5B77A] bg-[#34291F] px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#F8F4EC] hover:bg-[#8C6B43]"
            >
              Save
            </button>
          </div>
        </form>

        <section className={card}>
          <h2 className="mb-4 font-serif text-lg">Storage</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className={label}>Data storage</dt>
              <dd className="text-sm">
                {isFirebaseConfigured
                  ? 'Firebase Firestore + Storage (permanent, all devices) — guests/RSVPs/wishes still in this browser'
                  : 'Browser localStorage only — no backend connected yet'}
              </dd>
            </div>
            <div>
              <dt className={label}>Admin sign-in</dt>
              <dd className="text-sm">
                {isFirebaseConfigured
                  ? 'Firebase Authentication (email + password, verified by Google)'
                  : 'Local demo login only — configure Firebase for secure sign-in'}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-[#34291F]/70">
            Guest records live in this browser, so an invitation link opens for a guest in the same
            browser where it was created. Publishing the site does not copy this data to other devices.
            Wedding Content edits (names, photos, ABA/QR) follow the storage shown above.
          </p>
        </section>

        <section className={card}>
          <h2 className="mb-2 font-serif text-lg">Stored data</h2>
          <p className="mb-4 text-sm text-[#34291F]/70">
            Remove every guest, RSVP and wish saved in this browser. This cannot be undone.
          </p>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 border border-red-300 px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#8C2F2F] hover:bg-red-50"
          >
            Delete all guest data
          </button>
        </section>

        <section className={card}>
          <h2 className="mb-3 font-serif text-lg">Session</h2>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-[#D5B77A] px-5 py-2.5 text-xs uppercase tracking-[0.18em] hover:bg-[#F1E9DA]"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </section>
      </div>
      <ConfirmDialog
        open={confirmClear}
        title="Delete all guest data?"
        message="Every guest, invitation link, RSVP and wish stored in this browser will be permanently removed."
        confirmLabel="Delete all"
        onConfirm={handleClearAll}
        onCancel={() => setConfirmClear(false)}
      />
      <Toast toast={toast} />
    </>
  );
}
