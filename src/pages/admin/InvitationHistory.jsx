import React from 'react';
import { Copy } from 'lucide-react';

import PageHeader, { LoadState } from '../../components/admin/PageHeader';
import StatusBadge from '../../components/admin/StatusBadge';
import Toast, { useToast } from '../../components/admin/Toast';
import useAsyncData from '../../hooks/useAsyncData';
import { GuestService } from '../../services/guestStorage';
import { buildInvitationLink, copyText, formatDateTime } from '../../lib/utils';

const loadGuests = () => GuestService.list();

const VIA_LABEL = {
  telegram: 'Telegram',
  messenger: 'Messenger',
  whatsapp: 'WhatsApp',
  copy: 'Copied link',
  shared: 'Shared',
};

export default function InvitationHistory() {
  const { data: guests, loading, error, reload } = useAsyncData(loadGuests);
  const { toast, show } = useToast();

  const sharedCount = guests ? guests.filter((g) => g.lastSharedAt).length : 0;

  const handleCopy = async (guest) => {
    const ok = await copyText(buildInvitationLink(guest.invitationId));
    show(ok ? `Link copied for ${guest.name}` : 'Could not copy the link', ok ? 'success' : 'error');
    if (ok) {
      await GuestService.markShared(guest.id, 'copy').catch(() => {});
      reload();
    }
  };

  return (
    <>
      <PageHeader
        title="Invitation History"
        subtitle={guests ? `${sharedCount} of ${guests.length} invitations have been shared.` : 'Every invitation created, and when it was shared.'}
      />

      <LoadState loading={loading} error={error} onRetry={reload}>
        {guests && guests.length === 0 && (
          <p className="border border-dashed border-[#D5B77A] bg-white px-6 py-12 text-center text-sm text-[#34291F]/70">
            No invitations yet. Add guests in Guest Management.
          </p>
        )}
        {guests && guests.length > 0 && (
          <div className="overflow-x-auto border border-[#D5B77A]/60 bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#F1E9DA] text-[11px] uppercase tracking-[0.15em] text-[#8C6B43]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Guest</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold">Last shared</th>
                  <th className="px-4 py-3 font-semibold">RSVP</th>
                  <th className="px-4 py-3 text-right font-semibold">Link</th>
                </tr>
              </thead>
              <tbody>
                {guests.map((g) => (
                  <tr key={g.id} className="border-t border-[#D5B77A]/30">
                    <td className="px-4 py-3 font-medium">{g.name}</td>
                    <td className="px-4 py-3 text-[#34291F]/80">{formatDateTime(g.createdAt)}</td>
                    <td className="px-4 py-3 text-[#34291F]/80">
                      {g.lastSharedAt ? (
                        <>
                          {formatDateTime(g.lastSharedAt)}
                          <span className="ml-2 text-xs text-[#8C6B43]">
                            via {VIA_LABEL[g.lastSharedVia] || g.lastSharedVia}
                          </span>
                        </>
                      ) : (
                        <span className="text-[#34291F]/50">Not shared yet</span>
                      )}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={g.rsvpStatus} /></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleCopy(g)}
                        aria-label={`Copy invitation link for ${g.name}`}
                        className="p-2 text-[#8C6B43] hover:bg-[#F1E9DA]"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </LoadState>
      <Toast toast={toast} />
    </>
  );
}
