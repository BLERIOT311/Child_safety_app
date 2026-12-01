// A React hook that polls the server for the newest position.
// Usage: const { location, error, loading, refresh } = useLatestLocation(deviceId);
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getLatestLocation } from './api';
import { POLL_INTERVAL_MS } from './config';

export function useLatestLocation(deviceId) {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const busy = useRef(false); // stops a new request starting while one is running

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const latest = await getLatestLocation(deviceId);
      setLocation(latest);
      setError(null);
    } catch (err) {
      setError(err.message); // keep showing the last known position
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [deviceId]);

  useEffect(() => {
    let timer = null;
    const start = () => {
      if (timer) return;
      refresh();
      timer = setInterval(refresh, POLL_INTERVAL_MS);
    };
    const stop = () => {
      clearInterval(timer);
      timer = null;
    };

    start();
    // Stop polling while the app is in the background to save battery and data.
    const sub = AppState.addEventListener('change', (state) => (state === 'active' ? start() : stop()));
    return () => {
      stop();
      sub.remove();
    };
  }, [refresh]);

  return { location, error, loading, refresh };
}
