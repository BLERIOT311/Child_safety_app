// History of "left School" / "Back in School" alerts.
import { useCallback } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../components/theme';
import { Card, ErrorText } from '../../components/ui';
import { getAlerts } from '../../services/api';
import { ALERT_POLL_INTERVAL_MS } from '../../services/config';
import { alertTitle } from '../../services/notifications';
import { usePolling } from '../../services/usePolling';

function when(iso) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const today = new Date().toDateString() === d.toDateString();
  return today ? `Today, ${time}` : `${d.toLocaleDateString()}, ${time}`;
}

export default function AlertsScreen() {
  const c = useTheme();
  const load = useCallback(() => getAlerts(50), []);
  const { data, error, loading, refresh } = usePolling(load, ALERT_POLL_INTERVAL_MS);

  return (
    <FlatList
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.list}
      data={data || []}
      keyExtractor={(a) => String(a.id)}
      refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
      ListHeaderComponent={<ErrorText>{error}</ErrorText>}
      ListEmptyComponent={
        loading ? null : (
          <Card>
            <Text style={[styles.title, { color: c.ink }]}>No alerts yet</Text>
            <Text style={{ color: c.mute, fontSize: 16 }}>
              When your child leaves or comes back to a safe zone, it shows here.
            </Text>
          </Card>
        )
      }
      renderItem={({ item }) => (
        <View style={[styles.row, { backgroundColor: c.card, borderColor: c.line }]}>
          <View style={[styles.mark, { backgroundColor: item.kind === 'exit' ? c.danger : c.ok }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: c.ink }]}>{alertTitle(item)}</Text>
            <Text style={{ color: c.mute, fontSize: 15 }}>{when(item.createdAt)}</Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 14, borderWidth: 1 },
  mark: { width: 10, height: 10, borderRadius: 5 },
  title: { fontSize: 17, fontWeight: '600' },
});
