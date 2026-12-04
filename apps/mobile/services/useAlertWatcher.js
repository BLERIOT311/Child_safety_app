// While the app is open, checks for new alerts every 10 s. When real push
// isn't available (Expo Go), it shows them as local notifications instead.
import { useCallback, useEffect, useRef } from 'react';
import { getAlerts } from './api';
import { ALERT_POLL_INTERVAL_MS } from './config';
import { alertTitle, showLocalNotification } from './notifications';
import { usePolling } from './usePolling';

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function useAlertWatcher({ enabled, pushActive }) {
  const load = useCallback(() => getAlerts(10), []);
  const { data } = usePolling(load, ALERT_POLL_INTERVAL_MS, enabled);
  const lastSeenId = useRef(null);

  useEffect(() => {
    if (!data) return;
    const newestId = data[0]?.id ?? 0;
    if (lastSeenId.current === null) {
      lastSeenId.current = newestId; // first load: don't replay old alerts
      return;
    }
    const fresh = data.filter((a) => a.id > lastSeenId.current).reverse();
    lastSeenId.current = Math.max(lastSeenId.current, newestId);
    if (pushActive) return; // the server's push already notified this phone
    for (const a of fresh) {
      const verb = a.kind === 'exit' ? 'left' : 'arrived back in';
      showLocalNotification(alertTitle(a), `${a.deviceName} ${verb} ${a.geofenceName} at ${formatTime(a.createdAt)}`, {
        type: 'geofence',
      }).catch(() => {});
    }
  }, [data, pushActive]);
}
