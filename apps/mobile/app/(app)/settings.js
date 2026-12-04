// Account and device settings.
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Text } from 'react-native';
import DeviceKeyCard from '../../components/DeviceKeyCard';
import { useTheme } from '../../components/theme';
import { Button, Card, ErrorText, Screen } from '../../components/ui';
import { newDeviceKey } from '../../services/api';
import { useAuth } from '../../services/auth';
import { API_URL } from '../../services/config';
import { useDevice } from '../../services/device';

export default function SettingsScreen() {
  const c = useTheme();
  const { user, signOut } = useAuth();
  const { device } = useDevice();
  const [newKey, setNewKey] = useState(null);
  const [error, setError] = useState(null);

  const rotateKey = () => {
    Alert.alert('Make a new device key?', 'The old key stops working. You’ll need to put the new one in the SafeTag.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'New key',
        onPress: async () => {
          try {
            setNewKey((await newDeviceKey(device.id)).key);
          } catch (err) {
            setError(err.message);
          }
        },
      },
    ]);
  };

  const label = { color: c.mute, fontSize: 14 };
  const value = { color: c.ink, fontSize: 17 };

  return (
    <Screen>
      <Card>
        <Text style={label}>Logged in as</Text>
        <Text style={value}>{user?.email ?? '…'}</Text>
        <Text style={label}>Server</Text>
        <Text style={value} selectable>{API_URL}</Text>
      </Card>

      {device ? (
        <Card>
          <Text style={label}>Child’s SafeTag</Text>
          <Text style={value}>{device.name}</Text>
          <Text style={label}>Device ID</Text>
          <Text style={[value, { fontFamily: 'monospace' }]} selectable>{device.id}</Text>
          <Button title="Make a new device key" kind="secondary" onPress={rotateKey} />
        </Card>
      ) : null}
      {newKey ? <DeviceKeyCard deviceId={device.id} deviceKey={newKey} /> : null}

      <ErrorText>{error}</ErrorText>
      <Button title="Privacy policy" kind="secondary" onPress={() => Linking.openURL(`${API_URL}/privacy`)} />
      <Button title="Log out" kind="secondary" onPress={signOut} />
      <Button title="Delete account" kind="dangerOutline" onPress={() => router.push('/delete-account')} />
    </Screen>
  );
}
