// Runs `load` now and then every `intervalMs`, while the app is open.
// Returns { data, error, loading, refresh }.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

export function usePolling(load, intervalMs, enabled = true) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const busy = useRef(false); // stops a new request starting while one is running

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      setData(await load());
      setError(null);
    } catch (err) {
      setError(err.message); // keep showing the last good data
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer = null;
    const start = () => {
      if (timer) return;
      refresh();
      timer = setInterval(refresh, intervalMs);
    };
    const stop = () => {
      clearInterval(timer);
      timer = null;
    };
    start();
    // Stop while the app is in the background to save battery and data.
    const sub = AppState.addEventListener('change', (state) => (state === 'active' ? start() : stop()));
    return () => {
      stop();
      sub.remove();
    };
  }, [refresh, intervalMs, enabled]);

  return { data, error, loading, refresh };
}
