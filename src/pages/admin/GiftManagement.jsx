import React, { useState } from 'react';
import { BadgeCheck, ExternalLink, Eye, HandCoins, Info, Loader2, Search, X, XCircle } from 'lucide-react';

import PageHeader, { LoadState } from '../../components/admin/PageHeader';
import StatusBadge from '../../components/admin/StatusBadge';
import Toast, { useToast } from '../../components/admin/Toast';
import useWeddingGifts from '../../hooks/useWeddingGifts';
import { WeddingGiftService, formatGiftAmount } from '../../services/weddingGifts';
import { formatDateTime } from '../../lib/utils';

const STATUS_TABS = [
  { key: 'all', label: 'All gifts' },
  { key: 'pending_verification', label: 'Pending verification' },
  { key: 'verified', label: 'Verified' },
  { key: 'rejected', label: 'Rejected' },
];

const CURRENCY_OPTIONS = [
  { value: 'all', label: 'All currencies' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'KHR', label: 'KHR (៛)' },
];

const selectClass =
  'border border-[#D5B77A]/60 bg-white px-3 py-2 text-sm text-[#34291F] focus:border-[#8C6B43] focus:outline-none';

export default function GiftManagement() {
  const { data: gifts, loading, error, reload } = useWeddingGifts();
  const { toast, show } = useToast();
  const [statusFilter, setStatusFilter] = useState('all');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [receipt, setReceipt] = useState(null);

  const counts = {
    all: gifts.length,
    pending_verification: gifts.filter((g) => g.paymentStatus === 'pending_verification').length,
    verified: gifts.filter((g) => g.paymentStatus === 'verified').length,
    rejected: gifts.filter((g) => g.paymentStatus === 'rejected').length,
  };

  const query = search.trim().toLowerCase();
  const filtered = gifts.filter((g) => {
    if (statusFilter !== 'all' && g.paymentStatus !== statusFilter) return false;
    if (currencyFilter !== 'all' && g.currency !== currencyFilter) return false;
    if (query && !g.guestName.toLowerCase().includes(query)) return false;
    return true;
  });

  const hasFilters = Boolean(search) || currencyFilter !== 'all' || statusFilter !== 'all';
  const clearFilters = () => {
    setSearch('');
    setCurrencyFilter('all');
    setStatusFilter('all');
  };

  const updateStatus = async (gift, status) => {
    if (updatingId) return;
    setUpdatingId(gift.id);
    try {
      await WeddingGiftService.setPaymentStatus(gift.id, status);
      // The onSnapshot listener refreshes the list in real time.
      show(status === 'verified' ? 'Payment marked as verified' : 'Payment marked as rejected');
    } catch (err) {
      console.error(err);
      show(err.message || 'Could not update the payment status', 'error');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <>
      <PageHeader
        title="Wedding Gifts"
        subtitle="Remote gifts sent by guests who cannot attend. Amounts stay pending until you confirm the transfer in your ABA account."
      />

      <div className="mb-6 flex items-start gap-3 border border-[#D5B77A] bg-[#F1E4C3] px-5 py-3 text-xs leading-relaxed text-[#5A4524] sm:text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Guests never verify payments.</strong> A submitted amount is only the guest’s
          declaration — check your ABA account (and the receipt screenshot) before marking a gift
          as Verified. Rejected gifts stay listed for your records.
        </p>
      </div>

      {/* Status filter */}
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUS_TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`border px-4 py-2 text-xs uppercase tracking-[0.15em] transition-colors ${
              statusFilter === key
                ? 'border-[#34291F] bg-[#34291F] text-[#F8F4EC]'
                : 'border-[#D5B77A]/60 bg-white text-[#34291F] hover:border-[#8C6B43]'
            }`}
          >
            {label}
            <span className="ml-1.5 opacity-70">{counts[key]}</span>
          </button>
        ))}
      </div>

      {/* Search + currency filter */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C6B43]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by guest name…"
            aria-label="Search by guest name"
            className="w-full border border-[#D5B77A]/60 bg-white py-2 pl-9 pr-3 text-sm text-[#34291F] focus:border-[#8C6B43] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by currency"
          value={currencyFilter}
          onChange={(e) => setCurrencyFilter(e.target.value)}
          className={selectClass}
        >
          {CURRENCY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs uppercase tracking-wider text-[#8C6B43] hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        <div className="overflow-x-auto border border-[#D5B77A]/60 bg-white">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-[#F1E9DA] text-[11px] uppercase tracking-[0.15em] text-[#8C6B43]">
              <tr>
                <th className="px-4 py-3 font-semibold">Guest</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Message</th>
                <th className="px-4 py-3 font-semibold">Receipt</th>
                <th className="px-4 py-3 font-semibold">Submitted</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((g) => {
                const busy = updatingId === g.id;
                return (
                  <tr key={g.id} className="border-t border-[#D5B77A]/30 align-top">
                    <td className="px-4 py-3">
                      <p className="font-medium">{g.guestName || '—'}</p>
                      <p className="text-xs text-[#34291F]/60">{g.phone || 'No phone'}</p>
                      <p className="mt-1 text-[11px] uppercase tracking-wider text-[#8C6B43]">
                        Cannot attend
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {formatGiftAmount(g.amount, g.currency)}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-[#34291F]/80">
                      {g.message ? <span className="whitespace-pre-line">{g.message}</span> : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {g.receiptImageUrl ? (
                        <button
                          type="button"
                          onClick={() => setReceipt(g)}
                          aria-label={`View receipt from ${g.guestName}`}
                          className="group relative block h-14 w-14 overflow-hidden border border-[#D5B77A]/60 bg-[#F8F4EC]"
                        >
                          <img src={g.receiptImageUrl} alt="" className="h-full w-full object-cover" />
                          <span className="absolute inset-0 flex items-center justify-center bg-[#34291F]/45 opacity-0 transition-opacity group-hover:opacity-100">
                            <Eye className="h-4 w-4 text-[#F8F4EC]" />
                          </span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#34291F]/50">No receipt</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#34291F]/80">
                      {formatDateTime(g.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={g.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          disabled={busy || g.paymentStatus === 'verified'}
                          onClick={() => updateStatus(g, 'verified')}
                          className="inline-flex items-center gap-1.5 border border-emerald-300 px-3 py-1.5 text-xs uppercase tracking-wider text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {busy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <BadgeCheck className="h-3.5 w-3.5" />
                          )}
                          Verify
                        </button>
                        <button
                          type="button"
                          disabled={busy || g.paymentStatus === 'rejected'}
                          onClick={() => updateStatus(g, 'rejected')}
                          className="inline-flex items-center gap-1.5 border border-red-300 px-3 py-1.5 text-xs uppercase tracking-wider text-[#8C2F2F] hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#34291F]/60">
                    <HandCoins className="mx-auto mb-2 h-6 w-6 text-[#D5B77A]" />
                    {gifts.length === 0
                      ? 'No wedding gifts have been submitted yet.'
                      : 'No gifts match these filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </LoadState>

      {/* Receipt screenshot viewer */}
      {receipt && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#34291F]/70 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setReceipt(null)}
        >
          <div
            className="relative w-full max-w-lg border border-[#D5B77A] bg-[#F8F4EC] p-4 shadow-2xl sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setReceipt(null)}
              aria-label="Close receipt"
              className="absolute right-3 top-3 p-1.5 text-[#34291F] hover:text-[#8C6B43]"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="mb-3 pr-10">
              <p className="font-serif text-lg text-[#34291F]">{receipt.guestName}</p>
              <p className="text-xs text-[#34291F]/60">
                {formatGiftAmount(receipt.amount, receipt.currency)} · {formatDateTime(receipt.createdAt)}
              </p>
            </div>
            <img
              src={receipt.receiptImageUrl}
              alt={`Payment receipt from ${receipt.guestName}`}
              className="max-h-[70vh] w-full border border-[#D5B77A]/60 bg-white object-contain"
            />
            <a
              href={receipt.receiptImageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 border border-[#D5B77A] px-4 py-2 text-xs uppercase tracking-[0.15em] hover:bg-[#F1E9DA]"
            >
              <ExternalLink className="h-4 w-4" /> Open full size
            </a>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </>
  );
}
