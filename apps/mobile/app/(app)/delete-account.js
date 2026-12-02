// Delete the account and all its data (Google Play requires this in the app).
import { useState } from 'react';
import { Text } from 'react-native';
import { useTheme } from '../../components/theme';
import { Button, Card, ErrorText, Field, Screen } from '../../components/ui';
import { deleteAccount } from '../../services/api';
import { useAuth } from '../../services/auth';

export default function DeleteAccountScreen() {
  const c = useTheme();
  const { signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      await signOut(); // back to the login screen
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card>
        <Text style={{ fontSize: 20, fontWeight: '700', color: c.ink }}>This can’t be undone</Text>
        <Text style={{ fontSize: 16, color: c.mute }}>
          Your account, your child’s SafeTag, all positions, safe zones and alerts are deleted right away. The
          SafeTag device will stop working with this account.
        </Text>
      </Card>
      <Field
        label="Type your password to confirm"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Delete my account" kind="danger" onPress={submit} busy={busy} disabled={!password} />
    </Screen>
  );
}
