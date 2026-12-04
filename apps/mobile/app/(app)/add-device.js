// Add the child's SafeTag: give it a name, get its ID and secret key.
import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import DeviceKeyCard from '../../components/DeviceKeyCard';
import { useTheme } from '../../components/theme';
import { Button, ErrorText, Field, Screen } from '../../components/ui';
import { createDevice } from '../../services/api';
import { useDevice } from '../../services/device';

export default function AddDeviceScreen() {
  const c = useTheme();
  const { reload } = useDevice();
  const [name, setName] = useState('');
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      setCreated(await createDevice(name.trim()));
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <Screen>
        <Text style={{ fontSize: 22, fontWeight: '700', color: c.ink }}>{created.name}’s SafeTag is added</Text>
        <DeviceKeyCard deviceId={created.id} deviceKey={created.key} />
        <Button title="Done" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Text style={{ fontSize: 16, color: c.mute }}>
        Use your child’s first name. It appears in alerts, like “Ama left School at 10:42”.
      </Text>
      <Field label="Child’s name" value={name} onChangeText={setName} placeholder="Ama" maxLength={40} onSubmitEditing={submit} />
      <ErrorText>{error}</ErrorText>
      <Button title="Add SafeTag" onPress={submit} busy={busy} disabled={!name.trim()} />
    </Screen>
  );
}
