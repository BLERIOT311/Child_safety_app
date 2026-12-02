// Polls the server for the newest position of a device.
// Usage: const { location, error, loading, refresh } = useLatestLocation(deviceId);
import { useCallback } from 'react';
import { getLatestLocation } from './api';
import { POLL_INTERVAL_MS } from './config';
import { usePolling } from './usePolling';

export function useLatestLocation(deviceId) {
  const load = useCallback(() => getLatestLocation(deviceId), [deviceId]);
  const { data, error, loading, refresh } = usePolling(load, POLL_INTERVAL_MS, Boolean(deviceId));
  return { location: data, error, loading, refresh };
}
