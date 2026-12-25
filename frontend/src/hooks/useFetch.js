import { useCallback, useEffect, useState } from 'react';

/**
 * Small data-fetching hook for GET requests.
 * Keeps previous data while reloading so pages don't flash their loader on refresh.
 *
 * const { data, loading, error, reload } = useFetch(() => catalogApi.restaurants(), []);
 */
export function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(fetcher)
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null });
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            data: null,
            loading: false,
            error: err?.message || 'Something went wrong while loading data.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setTick((t) => t + 1);
  }, []);

  return { ...state, reload };
}

export default useFetch;
