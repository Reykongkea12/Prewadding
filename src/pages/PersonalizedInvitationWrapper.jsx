import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';

import AnimatedInvitation from '../components/ui/AnimatedInvitation';
import {
  InvitationLoading,
  InvitationNotFound,
  InvitationError,
} from '../components/invitation/InvitationStates';
import InvitationPage from './InvitationPage';
import { GuestService } from '../services/guestStorage';

/**
 * /invitation/:invitationId
 *  loading -> (not found | error | envelope "Dear <name>" -> full invitation page)
 */
export default function PersonalizedInvitationWrapper() {
  const { invitationId: routeInvitationId, guestId } = useParams();
  const invitationId = routeInvitationId || guestId;
  const [lang, setLang] = useState('en');
  const [envelopeOpen, setEnvelopeOpen] = useState(true);
  const [state, setState] = useState({ status: 'loading', guest: null });

  const load = useCallback(async () => {
    setState({ status: 'loading', guest: null });
    try {
      const guest = await GuestService.getByInvitationId(invitationId);
      setState(guest ? { status: 'ready', guest } : { status: 'notfound', guest: null });
    } catch (err) {
      console.error('Could not load invitation:', err);
      setState({ status: 'error', guest: null });
    }
  }, [invitationId]);

  useEffect(() => {
    load();
  }, [load]);

  // Personal links should not be indexed by search engines.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => document.head.removeChild(meta);
  }, []);

  if (state.status === 'loading') return <InvitationLoading />;
  if (state.status === 'notfound') return <InvitationNotFound />;
  if (state.status === 'error') return <InvitationError onRetry={load} />;

  const { guest } = state;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8F4EC] text-[#34291F] selection:bg-[#D5B77A] selection:text-[#34291F]">
        <AnimatedInvitation
          isOpen={envelopeOpen}
          onComplete={() => setEnvelopeOpen(false)}
          lang={lang}
          setLang={setLang}
          guestName={guest.name}
          showFlowers
        />

        <InvitationPage
          guest={guest}
          invitationId={invitationId}
          lang={lang}
          setLang={setLang}
          onOpenInvitation={() => setEnvelopeOpen(true)}
          onRsvpSubmitted={(rsvpStatus) =>
            setState((s) => ({ ...s, guest: { ...s.guest, rsvpStatus } }))
          }
        />
      </div>
    </MotionConfig>
  );
}
