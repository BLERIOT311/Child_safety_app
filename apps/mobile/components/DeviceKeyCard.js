// Shows a device ID and secret key once, with how to use them.
import { Text } from 'react-native';
import { useTheme } from './theme';
import { Card } from './ui';

export default function DeviceKeyCard({ deviceId, deviceKey }) {
  const c = useTheme();
  const mono = { fontFamily: 'monospace', fontSize: 15, color: c.ink };
  return (
    <Card>
      <Text style={{ color: c.mute, fontSize: 14 }}>Device ID</Text>
      <Text selectable style={mono}>{deviceId}</Text>
      <Text style={{ color: c.mute, fontSize: 14 }}>Device key</Text>
      <Text selectable style={mono}>{deviceKey}</Text>
      <Text style={{ color: c.danger, fontSize: 15, fontWeight: '600' }}>
        Write the key down now. It is shown only once.
      </Text>
      <Text style={{ color: c.mute, fontSize: 15 }}>
        Until the SafeTag hardware is ready, test with the fake device on your computer:
      </Text>
      <Text selectable style={[mono, { fontSize: 13 }]}>
        npm run fake-device -- --device {deviceId} --key {deviceKey}
      </Text>
    </Card>
  );
}
