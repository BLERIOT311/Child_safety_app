// Notifications: real push from the server (development/production builds),
// plus a fallback for Expo Go, where Android push no longer works.
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import * as api from './api';

const CHANNEL_ID = 'alerts'; // must match channelId in the server's push.js
let registeredToken = null;

// Show notifications even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const isExpoGo = Constants.executionEnvironment === 'storeClient';

async function ensureChannelAndPermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Safe zone alerts',
      // eslint-disable-next-line import/namespace -- exported via `export *`, the lint rule misses it
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 300, 200, 300],
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

// Returns { push: true } when real push is set up, otherwise
// { push: false, reason } and the app uses the in-app fallback.
export async function setUpNotifications() {
  const allowed = await ensureChannelAndPermission().catch(() => false);
  if (!allowed) return { push: false, reason: 'Notifications are turned off for SafeTag in phone settings' };
  if (!Device.isDevice) return { push: false, reason: 'Push needs a real phone, not an emulator' };
  if (isExpoGo && Platform.OS === 'android') {
    return { push: false, reason: 'Expo Go can’t receive push on Android; alerts show while the app is open' };
  }
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) return { push: false, reason: 'EAS project ID missing (see apps/mobile/README.md)' };

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.registerPushToken(token);
    registeredToken = token;
    return { push: true };
  } catch (err) {
    return { push: false, reason: `Push setup failed: ${err.message}` };
  }
}

// On logout: stop sending this account's alerts to this phone.
export async function forgetPushToken() {
  if (!registeredToken) return;
  const token = registeredToken;
  registeredToken = null;
  await api.unregisterPushToken(token);
}

// Shows a notification made by the app itself (no server push needed).
export async function showLocalNotification(title, body, data) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data, sound: 'default' },
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
  });
}

export function alertTitle(alert) {
  return alert.kind === 'exit'
    ? `${alert.deviceName} left ${alert.geofenceName}`
    : `Back in ${alert.geofenceName}`;
}
