import React, { useState } from 'react';
import { Trash2, Check, EyeOff } from 'lucide-react';

import PageHeader, { LoadState } from '../../components/admin/PageHeader';
import StatusBadge from '../../components/admin/StatusBadge';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import Toast, { useToast } from '../../components/admin/Toast';
import useAsyncData from '../../hooks/useAsyncData';
import { GuestService, WishService } from '../../services/guestStorage';
import { formatDateTime } from '../../lib/utils';

const load = async () => {
  const [guests, wishes] = await Promise.all([GuestService.list(), WishService.list()]);
  return { guests, wishes };
};

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Awaiting approval' },
  { key: 'approved', label: 'Approved' },
];

export default function GuestWishes() {
  const { data, loading, error, reload, setData } = useAsyncData(load);
  const { toast, show } = useToast();
  const [filter, setFilter] = useState('all');
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const nameOf = (id) => data?.guests.find((g) => g.id === id)?.name || 'Deleted guest';
  const wishes = data
    ? data.wishes.filter((w) =>
        filter === 'all' ? true : filter === 'approved' ? w.isApproved : !w.isApproved
      )
    : [];

  const toggleApproval = async (wish) => {
    const next = !wish.isApproved;
    try {
      await WishService.setApproved(wish.id, next);
      setData((d) => ({
        ...d,
        wishes: d.wishes.map((w) => (w.id === wish.id ? { ...w, isApproved: next } : w)),
      }));
      show(next ? 'Wish approved' : 'Wish hidden');
    } catch (err) {
      console.error(err);
      show(err.message || 'Could not update the wish', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await WishService.remove(deleting.id);
      show('Wish deleted');
      await reload();
    } catch (err) {
      console.error(err);
      show(err.message || 'Could not delete the wish', 'error');
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader title="Guest Wishes" subtitle="Read and approve the blessings your guests send." />

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`border px-4 py-2 text-xs uppercase tracking-[0.15em] transition-colors ${
              filter === key
                ? 'border-[#34291F] bg-[#34291F] text-[#F8F4EC]'
                : 'border-[#D5B77A]/60 bg-white text-[#34291F] hover:border-[#8C6B43]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        <div className="space-y-4">
          {wishes.map((w) => (
            <article key={w.id} className="border border-[#D5B77A]/60 bg-white p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{nameOf(w.invitationId)}</p>
                  <p className="text-xs text-[#34291F]/60">{formatDateTime(w.createdAt)}</p>
                </div>
                <StatusBadge status={w.isApproved ? 'approved' : 'pending'} />
              </div>
              <p className="whitespace-pre-line font-serif text-base italic leading-relaxed text-[#34291F]/90">
                “{w.wish}”
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => toggleApproval(w)}
                  className="inline-flex items-center gap-2 border border-[#D5B77A] px-3 py-2 text-xs uppercase tracking-wider text-[#34291F] hover:bg-[#F1E9DA]"
                >
                  {w.isApproved ? <EyeOff className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                  {w.isApproved ? 'Unapprove' : 'Approve'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(w)}
                  className="inline-flex items-center gap-2 border border-red-300 px-3 py-2 text-xs uppercase tracking-wider text-[#8C2F2F] hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </article>
          ))}
          {wishes.length === 0 && (
            <p className="border border-dashed border-[#D5B77A] bg-white px-6 py-12 text-center text-sm text-[#34291F]/60">
              No wishes here yet.
            </p>
          )}
        </div>
      </LoadState>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this wish?"
        message="This blessing will be permanently removed."
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
      <Toast toast={toast} />
    </>
  );
}
