import { useCallback, useState, useSyncExternalStore } from 'react';
import { isFirebaseConfigured } from '../lib/firebase';
import { getData, refreshData, subscribe } from '../services/firestoreData';

// Shared real-time hook for the collections cached in firestoreData.js.
// `key` is one of: 'guests' | 'rsvps' | 'wishes' | 'gifts'.
// Returns { data, loading, error, reload } where reload restarts the
// onSnapshot listeners (used by the Retry buttons).
export default function useLiveCollection(key) {
  const cache = useSyncExternalStore(subscribe, getData);
  const [retryError, setRetryError] = useState(null);
  const received = cache.received || {};
  const hasData = Boolean(received[key]);

  const reload = useCallback(async () => {
    setRetryError(null);
    try {
      await refreshData();
    } catch (err) {
      setRetryError(err);
    }
  }, []);

  const error = hasData ? cache.error || null : retryError || cache.error || null;
  const loading = isFirebaseConfigured ? !hasData && !error : false;

  return {
    data: cache[key] || [],
    loading,
    error,
    reload,
  };
}
