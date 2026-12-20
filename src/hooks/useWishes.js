import useLiveCollection from './useLiveCollection';

// Real-time guest wishes list from Firestore (wishes/{invitationId}).
// Returns { data, loading, error, reload }.
export default function useWishes() {
  return useLiveCollection('wishes');
}
