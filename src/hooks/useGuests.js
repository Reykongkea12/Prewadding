import useLiveCollection from './useLiveCollection';

// Real-time guests list from Firestore (guests/{invitationId}).
// Returns { data, loading, error, reload }.
export default function useGuests() {
  return useLiveCollection('guests');
}
