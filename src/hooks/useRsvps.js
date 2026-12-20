import useLiveCollection from './useLiveCollection';

// Real-time RSVP list from Firestore (rsvps/{invitationId}).
// Returns { data, loading, error, reload }.
export default function useRsvps() {
  return useLiveCollection('rsvps');
}
