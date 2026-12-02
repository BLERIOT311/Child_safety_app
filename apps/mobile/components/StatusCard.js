// The card at the bottom of the map: when the child was last seen,
// and whether the app can reach the server.
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';

function timeAgo(date, now) {
  const s = Math.max(0, Math.round((now - date) / 1000));
  if (s < 60) return `${s} s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return `${Math.round(m / 60)} h ago`;
}

export default function StatusCard({ location, error, loading, stale, now, zones = [], onCenter, onRetry }) {
  const dark = useColorScheme() === 'dark';
  const c = dark ? colors.dark : colors.light;

  let title;
  let detail;
  if (loading) {
    title = 'Looking for SafeTag…';
    detail = 'Connecting to the server';
  } else if (!location) {
    title = 'No position yet';
    detail = error || 'The device hasn’t sent its location yet';
  } else {
    const seen = new Date(location.recordedAt);
    title = stale ? 'Not updating' : 'Location live';
    detail = `Last seen ${seen.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${timeAgo(seen, now)}`;
  }

  // Which safe zones the child is in right now (as last checked by the server).
  const active = zones.filter((z) => z.enabled);
  const insideNames = active.filter((z) => z.inside === true).map((z) => z.name);
  let zoneLine = null;
  if (location && active.length > 0) {
    if (insideNames.length > 0) zoneLine = `Inside ${insideNames.join(', ')}`;
    else if (active.every((z) => z.inside === false)) zoneLine = 'Outside all safe zones';
  }

  const dotColor = error ? '#d93025' : stale || !location ? '#f0a500' : '#0f8a4b';

  return (
    <View style={[styles.card, { backgroundColor: c.card }]}>
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <View style={styles.text}>
          <Text style={[styles.title, { color: c.ink }]}>{title}</Text>
          <Text style={[styles.detail, { color: c.mute }]}>{detail}</Text>
          {zoneLine ? (
            <Text style={[styles.zone, { color: insideNames.length ? '#0f8a4b' : '#d93025' }]}>{zoneLine}</Text>
          ) : null}
          {error && location ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      </View>
      <View style={styles.actions}>
        {location ? (
          <Pressable onPress={onCenter} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
            <Text style={styles.buttonText}>Center on child</Text>
          </Pressable>
        ) : null}
        {error ? (
          <Pressable onPress={onRetry} style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
            <Text style={[styles.buttonText, styles.secondaryText]}>Try again</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const colors = {
  light: { card: '#ffffff', ink: '#0b0d14', mute: '#4a5064' },
  dark: { card: '#161b2c', ink: '#e9ecf5', mute: '#a3abc2' },
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 6 },
  text: { flex: 1 },
  title: { fontSize: 18, fontWeight: '600' },
  detail: { fontSize: 15, marginTop: 2 },
  zone: { fontSize: 15, fontWeight: '600', marginTop: 4 },
  error: { fontSize: 14, marginTop: 4, color: '#d93025' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#1240e0',
    justifyContent: 'center',
  },
  secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#1240e0' },
  pressed: { opacity: 0.7 },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  secondaryText: { color: '#1240e0' },
});
