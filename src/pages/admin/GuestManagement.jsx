import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';

import PageHeader, { LoadState } from '../../components/admin/PageHeader';
import GuestTable from '../../components/admin/GuestTable';
import GuestForm from '../../components/admin/GuestForm';
import GuestQrModal from '../../components/admin/GuestQrModal';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import Toast, { useToast } from '../../components/admin/Toast';
import useGuests from '../../hooks/useGuests';
import { GuestService } from '../../services/guestStorage';
import {
  buildInvitationLink,
  buildShareMessage,
  telegramShareUrl,
  whatsappShareUrl,
  messengerDeepLink,
  isMobileDevice,
  copyText,
} from '../../lib/utils';

export default function GuestManagement() {
  const { data: guests, loading, error, reload } = useGuests();
  const { toast, show } = useToast();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [qrGuest, setQrGuest] = useState(null);

  // The mobile bottom nav's "Add User" button links here with ?add=1:
  // open the Add guest form as soon as that flag appears.
  const [searchParams, setSearchParams] = useSearchParams();
  const addRequested = searchParams.get('add') === '1';

  useEffect(() => {
    if (!addRequested) return;
    setEditing(null);
    setFormOpen(true);
  }, [addRequested]);

  const closeForm = () => {
    setFormOpen(false);
    // Drop ?add=1 so the bottom nav goes back to highlighting "Data User".
    if (addRequested) {
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!guests) return [];
    return q ? guests.filter((g) => g.name.toLowerCase().includes(q)) : guests;
  }, [guests, search]);

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (guest) => {
    setEditing(guest);
    setFormOpen(true);
  };

  const handleSave = async (values) => {
    if (editing) {
      await GuestService.update(editing.id, values);
      show('Guest updated');
    } else {
      await GuestService.create(values);
      show('Guest added — invitation link is ready');
    }
    closeForm();
    // The onSnapshot listener updates the list in real time.
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await GuestService.remove(deleting.id);
      show('Guest deleted');
    } catch (err) {
      console.error(err);
      show(err.message || 'Could not delete the guest', 'error');
    } finally {
      setDeleteBusy(false);
      setDeleting(null);
    }
  };

  const rememberShare = (guest, channel) => {
    // The onSnapshot listener reflects the new share history automatically.
    GuestService.markShared(guest.id, channel).catch((err) =>
      console.error('Could not record share:', err)
    );
  };

  const handleCopy = async (guest) => {
    const ok = await copyText(buildInvitationLink(guest.invitationId));
    show(ok ? `Link copied for ${guest.name}` : 'Could not copy the link', ok ? 'success' : 'error');
    if (ok) rememberShare(guest, 'copy');
  };

  const handleViewInvitation = (guest) => {
    window.open(buildInvitationLink(guest.invitationId), '_blank', 'noopener,noreferrer');
  };

  const handleShare = async (guest, channel) => {
    const link = buildInvitationLink(guest.invitationId);
    const { text, full } = buildShareMessage(guest.name, link);

    if (channel === 'share') {
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Wedding Invitation', text, url: link });
          rememberShare(guest, 'shared');
        } catch (err) {
          if (err?.name !== 'AbortError') {
            const ok = await copyText(full);
            show(ok ? 'Share unavailable — message copied instead' : 'Could not share the link', ok ? 'success' : 'error');
            if (ok) rememberShare(guest, 'copy');
          }
        }
      } else {
        const ok = await copyText(full);
        show(ok ? 'Message copied — paste it to share' : 'Could not copy the message', ok ? 'success' : 'error');
        if (ok) rememberShare(guest, 'copy');
      }
      return;
    } else if (channel === 'telegram') {
      window.open(telegramShareUrl(link, text), '_blank', 'noopener,noreferrer');
    } else if (channel === 'whatsapp') {
      window.open(whatsappShareUrl(guest.phone, full), '_blank', 'noopener,noreferrer');
    } else if (channel === 'messenger') {
      if (isMobileDevice()) {
        window.location.href = messengerDeepLink(link);
      } else {
        // Messenger has no public web share URL without a Facebook app ID:
        // open Messenger and put the message on the clipboard instead.
        window.open('https://www.messenger.com/', '_blank', 'noopener,noreferrer');
        const ok = await copyText(full);
        show(ok ? 'Message copied — paste it into Messenger' : 'Open Messenger and paste the link', ok ? 'success' : 'error');
      }
    }
    rememberShare(guest, channel);
  };

  return (
    <>
      <PageHeader
        title="Guest Management"
        subtitle="Add guests and send each one a personal invitation link."
        action={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 border border-[#D5B77A] bg-[#34291F] px-5 py-3 text-xs uppercase tracking-[0.18em] text-[#F8F4EC] hover:bg-[#8C6B43]"
          >
            <Plus className="h-4 w-4 text-[#D5B77A]" />
            Add guest
          </button>
        }
      />

      <div className="relative mb-5 max-w-md">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C6B43]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by guest name…"
          aria-label="Search guests by name"
          className="w-full border border-[#D5B77A]/70 bg-white py-3 pl-10 pr-4 text-sm focus:border-[#8C6B43] focus:outline-none"
        />
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        {guests && guests.length === 0 && (
          <div className="border border-dashed border-[#D5B77A] bg-white px-6 py-14 text-center">
            <p className="font-serif text-lg text-[#34291F]">No guests yet</p>
            <p className="mt-1 text-sm text-[#34291F]/70">Add your first guest to generate a personal invitation link.</p>
          </div>
        )}

        {guests && guests.length > 0 && filtered.length === 0 && (
          <p className="border border-[#D5B77A]/60 bg-white px-6 py-10 text-center text-sm text-[#34291F]/70">
            No guest matches “{search}”.
          </p>
        )}

        {filtered.length > 0 && (
          <>
            <p className="mb-2 text-xs text-[#34291F]/60">
              Showing {filtered.length} of {guests.length} guests
            </p>
            <GuestTable
              guests={filtered}
              onEdit={openEdit}
              onDelete={setDeleting}
              onCopy={handleCopy}
              onShare={handleShare}
              onQr={setQrGuest}
              onViewInvitation={handleViewInvitation}
            />
          </>
        )}
      </LoadState>

      <GuestForm
        open={formOpen}
        initial={editing}
        onClose={closeForm}
        onSubmit={handleSave}
      />

      <GuestQrModal guest={qrGuest} onClose={() => setQrGuest(null)} onNotify={show} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this guest?"
        message={`${deleting?.name || 'This guest'} and their RSVP and wishes will be permanently removed. Their invitation link will stop working.`}
        busy={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />

      <Toast toast={toast} />
    </>
  );
}
