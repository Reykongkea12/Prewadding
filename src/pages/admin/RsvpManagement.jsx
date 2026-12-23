import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';

import PageHeader, { LoadState } from '../../components/admin/PageHeader';
import StatusBadge from '../../components/admin/StatusBadge';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import Toast, { useToast } from '../../components/admin/Toast';
import useGuests from '../../hooks/useGuests';
import useRsvps from '../../hooks/useRsvps';
import { GuestService, RsvpService } from '../../services/guestStorage';
import { formatDateTime } from '../../lib/utils';

const TABS = [
  { key: 'all', label: 'All responses' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'declined', label: 'Declined' },
  { key: 'pending', label: 'Pending' },
];

export default function RsvpManagement() {
  const guestsHook = useGuests();
  const rsvpsHook = useRsvps();
  const guests = guestsHook.data;
  const rsvps = rsvpsHook.data;
  const loading = guestsHook.loading || rsvpsHook.loading;
  const error = guestsHook.error || rsvpsHook.error;
  const reload = guestsHook.reload;
  const { toast, show } = useToast();
  const [tab, setTab] = useState('all');
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const nameOf = (id) => guests.find((g) => g.id === id)?.name || 'Deleted guest';
  const pendingGuests = guests.filter((g) => g.rsvpStatus === 'pending');
  const rows = tab === 'all' ? rsvps : rsvps.filter((r) => r.attendance === tab);

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await RsvpService.remove(deleting.id);
      // Keep the guest's status in sync with their newest remaining response.
      const remaining = rsvps.filter((r) => r.id !== deleting.id && r.invitationId === deleting.invitationId);
      const guest = guests.find((g) => g.id === deleting.invitationId);
      if (guest) await GuestService.setRsvpStatus(guest.id, remaining[0]?.attendance || 'pending');
      show('RSVP deleted');
      // The onSnapshot listeners refresh the list in real time.
    } catch (err) {
      console.error(err);
      show(err.message || 'Could not delete the RSVP', 'error');
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader title="RSVP Management" subtitle="Every response your guests have sent." />

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map(({ key, label }) => {
          const count =
            key === 'pending'
              ? pendingGuests.length
              : key === 'all'
              ? rsvps.length
              : rsvps.filter((r) => r.attendance === key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`border px-4 py-2 text-xs uppercase tracking-[0.15em] transition-colors ${
                tab === key
                  ? 'border-[#34291F] bg-[#34291F] text-[#F8F4EC]'
                  : 'border-[#D5B77A]/60 bg-white text-[#34291F] hover:border-[#8C6B43]'
              }`}
            >
              {label}
              {count !== undefined && <span className="ml-2 opacity-70">{count}</span>}
            </button>
          );
        })}
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        {tab === 'pending' ? (
          <div className="border border-[#D5B77A]/60 bg-white">
            {pendingGuests.map((g) => (
              <div key={g.id} className="flex items-center justify-between border-b border-[#D5B77A]/25 px-4 py-3 last:border-b-0">
                <div>
                  <p className="text-sm font-medium">{g.name}</p>
                  <p className="text-xs text-[#34291F]/60">{g.phone || 'No phone'}</p>
                </div>
                <StatusBadge status="pending" />
              </div>
            ))}
            {pendingGuests.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-[#34291F]/60">Everyone has responded.</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#D5B77A]/60 bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#F1E9DA] text-[11px] uppercase tracking-[0.15em] text-[#8C6B43]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Guest</th>
                  <th className="px-4 py-3 font-semibold">Response</th>
                  <th className="px-4 py-3 font-semibold">People</th>
                  <th className="px-4 py-3 font-semibold">Message</th>
                  <th className="px-4 py-3 font-semibold">Submitted</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-[#D5B77A]/30 align-top">
                    <td className="px-4 py-3 font-medium">{nameOf(r.invitationId)}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.attendance} /></td>
                    <td className="px-4 py-3">{r.attendance === 'confirmed' ? r.guestCount : '—'}</td>
                    <td className="max-w-xs px-4 py-3 text-[#34291F]/80">
                      {r.message || '—'}
                      {Number(r.giftAmount) > 0 && (
                        <div className="mt-1 text-[#8C6B43] font-medium">
                          💰 Gift Paid: {r.giftCurrency === 'KHR' ? Number(r.giftAmount).toLocaleString('en-US') + ' KHR' : '$' + Number(r.giftAmount).toFixed(2) + ' USD'}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#34291F]/80">{formatDateTime(r.submittedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleting(r)}
                        aria-label="Delete RSVP"
                        className="p-2 text-[#8C2F2F] hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#34291F]/60">
                      No responses here yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </LoadState>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this RSVP?"
        message="This response will be removed. If it was the guest's newest one, their status goes back to the previous response (or pending)."
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
      <Toast toast={toast} />
    </>
  );
}
