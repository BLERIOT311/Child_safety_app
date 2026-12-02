// Create account screen.
import { useState } from 'react';
import { Linking, Text } from 'react-native';
import { useTheme } from '../components/theme';
import { Button, ErrorText, Field, Screen } from '../components/ui';
import { useAuth } from '../services/auth';
import { API_URL } from '../services/config';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const c = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async () => {
    if (password.length < 8) return setError('Password must be at least 8 characters');
    if (password !== confirm) return setError('The two passwords don’t match');
    setBusy(true);
    setError(null);
    try {
      await signUp(email, password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Text style={{ fontSize: 16, color: c.mute }}>Create a parent account. You’ll add your child’s SafeTag next.</Text>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <Field label="Password (at least 8 characters)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      <Field label="Repeat password" value={confirm} onChangeText={setConfirm} secureTextEntry onSubmitEditing={submit} />
      <ErrorText>{error}</ErrorText>
      <Button title="Create account" onPress={submit} busy={busy} disabled={!email || !password || !confirm} />
      <Text style={{ fontSize: 14, color: c.mute }}>
        By creating an account you accept the{' '}
        <Text style={{ color: c.primary }} onPress={() => Linking.openURL(`${API_URL}/privacy`)}>
          privacy policy
        </Text>
        .
      </Text>
    </Screen>
  );
}
