// Screens for a logged-in parent. Also sets up notifications and opens the
// Alerts screen when a notification is tapped.
import * as Notifications from 'expo-notifications';
import { Stack, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTheme } from '../../components/theme';
import { DeviceProvider } from '../../services/device';
import { setUpNotifications } from '../../services/notifications';
import { useAlertWatcher } from '../../services/useAlertWatcher';

export default function AppLayout() {
  const c = useTheme();
  const [pushActive, setPushActive] = useState(false);

  useEffect(() => {
    setUpNotifications().then((result) => {
      setPushActive(result.push);
      if (!result.push) console.log('[notifications]', result.reason);
    });
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      if (response.notification.request.content.data?.type === 'geofence') router.push('/alerts');
    });
    return () => sub.remove();
  }, []);

  useAlertWatcher({ enabled: true, pushActive });

  return (
    <DeviceProvider>
      <Stack
        screenOptions={{
          headerTitleStyle: { fontWeight: '600', color: c.ink },
          headerStyle: { backgroundColor: c.card },
          headerTintColor: c.primary,
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'SafeTag' }} />
        <Stack.Screen name="zones/index" options={{ title: 'Safe zones' }} />
        <Stack.Screen name="zones/edit" options={{ title: 'Safe zone' }} />
        <Stack.Screen name="alerts" options={{ title: 'Alerts' }} />
        <Stack.Screen name="add-device" options={{ title: 'Add SafeTag' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="delete-account" options={{ title: 'Delete account' }} />
      </Stack>
    </DeviceProvider>
  );
}
