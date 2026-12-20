import useLiveCollection from './useLiveCollection';

// Real-time wedding gifts list from Firestore (weddingGifts/{giftId}).
// Returns { data, loading, error, reload }.
export default function useWeddingGifts() {
  return useLiveCollection('gifts');
}
