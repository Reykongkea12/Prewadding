import React from 'react';
import { Link } from 'react-router-dom';
import { Users, UserCheck, UserX, Clock, MessageSquare, Heart } from 'lucide-react';

import PageHeader, { LoadState } from '../../components/admin/PageHeader';
import StatusBadge from '../../components/admin/StatusBadge';
import useGuests from '../../hooks/useGuests';
import useRsvps from '../../hooks/useRsvps';
import useWishes from '../../hooks/useWishes';
import { formatDateTime } from '../../lib/utils';

// Latest RSVP per guest decides the headcount (rsvps arrive newest first).
function latestPerGuest(rsvps) {
  const seen = new Map();
  rsvps.forEach((r) => {
    if (!seen.has(r.invitationId)) seen.set(r.invitationId, r);
  });
  return [...seen.values()];
}

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="border border-[#D5B77A]/60 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#8C6B43]">{label}</p>
        <Icon className="h-5 w-5 text-[#D5B77A]" />
      </div>
      <p className="mt-3 font-serif text-3xl text-[#34291F]">{value}</p>
      {hint && <p className="mt-1 text-xs text-[#34291F]/60">{hint}</p>}
    </div>
  );
}

export default function Dashboard() {
  const guestsHook = useGuests();
  const rsvpsHook = useRsvps();
  const wishesHook = useWishes();
  const loading = guestsHook.loading || rsvpsHook.loading || wishesHook.loading;
  const error = guestsHook.error || rsvpsHook.error || wishesHook.error;
  // refreshData restarts every listener, so one reload call updates all three.
  const reload = guestsHook.reload;
  const data = {
    guests: guestsHook.data,
    rsvps: rsvpsHook.data,
    wishes: wishesHook.data,
  };

  const stats = (() => {
    const { guests, rsvps, wishes } = data;
    const latest = latestPerGuest(rsvps);
    return {
      total: guests.length,
      confirmed: guests.filter((g) => g.rsvpStatus === 'confirmed').length,
      declined: guests.filter((g) => g.rsvpStatus === 'declined').length,
      pending: guests.filter((g) => g.rsvpStatus === 'pending').length,
      headcount: latest
        .filter((r) => r.attendance === 'confirmed')
        .reduce((sum, r) => sum + (Number(r.guestCount) || 0), 0),
      wishes: wishes.length,
      wishesToReview: wishes.filter((w) => !w.isApproved).length,
    };
  })();

  const nameById = (id) => data.guests.find((g) => g.id === id)?.name || 'Unknown guest';

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A quick look at your guest list and responses." />

      <LoadState loading={loading} error={error} onRetry={reload}>
        {stats && (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              <StatCard icon={Users} label="Total guests" value={stats.total} />
              <StatCard icon={UserCheck} label="Confirmed" value={stats.confirmed} hint={`${stats.headcount} people attending`} />
              <StatCard icon={UserX} label="Declined" value={stats.declined} />
              <StatCard icon={Clock} label="Pending" value={stats.pending} />
              <StatCard icon={MessageSquare} label="Wishes" value={stats.wishes} hint={`${stats.wishesToReview} awaiting approval`} />
              <StatCard icon={Heart} label="Attending guests" value={stats.headcount} hint="From latest confirmed RSVPs" />
            </div>

            <div className="mt-10 grid gap-8 lg:grid-cols-2">
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-serif text-xl text-[#34291F]">Recent RSVPs</h2>
                  <Link to="/admin/rsvps" className="text-xs uppercase tracking-wider text-[#8C6B43] hover:underline">
                    View all
                  </Link>
                </div>
                <div className="border border-[#D5B77A]/60 bg-white">
                  {data.rsvps.slice(0, 5).map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-3 border-b border-[#D5B77A]/25 px-4 py-3 last:border-b-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{nameById(r.invitationId)}</p>
                        <p className="text-xs text-[#34291F]/60">{formatDateTime(r.submittedAt)}</p>
                      </div>
                      <StatusBadge status={r.attendance} />
                    </div>
                  ))}
                  {data.rsvps.length === 0 && (
                    <p className="px-4 py-8 text-center text-sm text-[#34291F]/60">No RSVPs yet.</p>
                  )}
                </div>
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-serif text-xl text-[#34291F]">Latest wishes</h2>
                  <Link to="/admin/wishes" className="text-xs uppercase tracking-wider text-[#8C6B43] hover:underline">
                    View all
                  </Link>
                </div>
                <div className="border border-[#D5B77A]/60 bg-white">
                  {data.wishes.slice(0, 4).map((w) => (
                    <div key={w.id} className="border-b border-[#D5B77A]/25 px-4 py-3 last:border-b-0">
                      <p className="line-clamp-2 text-sm italic text-[#34291F]/85">“{w.wish}”</p>
                      <p className="mt-1 text-xs text-[#8C6B43]">— {nameById(w.invitationId)}</p>
                    </div>
                  ))}
                  {data.wishes.length === 0 && (
                    <p className="px-4 py-8 text-center text-sm text-[#34291F]/60">No wishes yet.</p>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </LoadState>
    </>
  );
}
