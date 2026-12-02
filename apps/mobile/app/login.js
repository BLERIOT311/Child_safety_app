// Log in screen.
import { Link } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { useTheme } from '../components/theme';
import { Button, ErrorText, Field, Screen } from '../components/ui';
import { useAuth } from '../services/auth';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const c = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Text style={{ fontSize: 28, fontWeight: '700', color: c.ink }}>SafeTag</Text>
      <Text style={{ fontSize: 16, color: c.mute }}>See where your child is, and know when they leave a safe place.</Text>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        textContentType="password"
        onSubmitEditing={submit}
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Log in" onPress={submit} busy={busy} disabled={!email || !password} />
      <Link href="/register" style={{ color: c.primary, fontSize: 16, paddingVertical: 8 }}>
        No account yet? Create one
      </Link>
    </Screen>
  );
}
