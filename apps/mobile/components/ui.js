// Small building blocks shared by the screens: buttons, text fields, cards.
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from './theme';

export function Button({ title, onPress, kind = 'primary', busy = false, disabled = false }) {
  const c = useTheme();
  // kinds: primary (filled blue), secondary (blue outline),
  //        danger (filled red), dangerOutline (red outline)
  const filled = kind === 'primary' || kind === 'danger';
  const color = kind.startsWith('danger') ? c.danger : c.primary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.button,
        filled ? { backgroundColor: color } : { borderWidth: 1, borderColor: color },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={filled ? c.primaryInk : color} />
      ) : (
        <Text style={[styles.buttonText, { color: filled ? c.primaryInk : color }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }) {
  const c = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: c.mute }]}>{label}</Text>
      <TextInput
        placeholderTextColor={c.mute}
        style={[styles.input, { color: c.ink, borderColor: c.line, backgroundColor: c.card }]}
        {...props}
      />
    </View>
  );
}

export function Screen({ children, scroll = true }) {
  const c = useTheme();
  if (!scroll) return <View style={[styles.screen, { backgroundColor: c.bg }]}>{children}</View>;
  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.screen}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }) {
  const c = useTheme();
  return <View style={[styles.card, { backgroundColor: c.card, borderColor: c.line }, style]}>{children}</View>;
}

export function ErrorText({ children }) {
  const c = useTheme();
  if (!children) return null;
  return <Text style={[styles.error, { color: c.danger }]}>{children}</Text>;
}

export const styles = StyleSheet.create({
  screen: { padding: 16, gap: 16, flexGrow: 1 },
  button: { minHeight: 48, paddingHorizontal: 18, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600' },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '500' },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, fontSize: 16 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 10 },
  error: { fontSize: 15 },
});
