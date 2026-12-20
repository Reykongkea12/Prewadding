import React from 'react';

const STYLES = {
  confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  declined: 'bg-rose-50 text-rose-800 border-rose-300',
  pending: 'bg-amber-50 text-amber-800 border-amber-300',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  pending_verification: 'bg-amber-50 text-amber-800 border-amber-300',
  verified: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  rejected: 'bg-rose-50 text-rose-800 border-rose-300',
};

const LABELS = {
  pending_verification: 'Pending Verification',
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block border px-2.5 py-0.5 text-[11px] font-medium capitalize tracking-wide ${
        STYLES[status] || STYLES.pending
      }`}
    >
      {LABELS[status] || status}
    </span>
  );
}
