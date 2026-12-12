import { useState, useEffect, useCallback } from 'react';

// `loader` must be a stable function (defined outside the component or memoized).
export default function useAsyncData(loader) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loader();
      setState({ data, loading: false, error: null });
    } catch (error) {
      console.error(error);
      setState({ data: null, loading: false, error });
    }
  }, [loader]);

  useEffect(() => {
    load();
  }, [load]);

  const setData = useCallback((updater) => {
    setState((s) => ({
      ...s,
      data: typeof updater === 'function' ? updater(s.data) : updater,
    }));
  }, []);

  return { ...state, reload: load, setData };
}
