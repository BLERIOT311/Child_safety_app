// List of safe zones, with an on/off switch for each.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Switch, Text, View } from 'react-native';
import { useTheme } from '../../../components/theme';
import { Button, Card, ErrorText } from '../../../components/ui';
import { getGeofences, updateGeofence } from '../../../services/api';
import { useDevice } from '../../../services/device';

function stateText(zone) {
  if (!zone.enabled) return 'Paused: no alerts';
  if (zone.inside === true) return 'Child is inside';
  if (zone.inside === false) return 'Child is outside';
  return 'Waiting for the next position';
}

export default function ZonesScreen() {
  const c = useTheme();
  const { device } = useDevice();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!device) return;
    try {
      setZones(await getGeofences(device.id));
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [device]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // Turn alerts on/off. The switch moves at once and goes back if saving fails.
  const toggle = async (zone, enabled) => {
    setZones((list) => list.map((z) => (z.id === zone.id ? { ...z, enabled, inside: null } : z)));
    try {
      const saved = await updateGeofence(zone.id, { enabled });
      setZones((list) => list.map((z) => (z.id === zone.id ? saved : z)));
    } catch (err) {
      setError(err.message);
      setZones((list) => list.map((z) => (z.id === zone.id ? zone : z)));
    }
  };

  return (
    <FlatList
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.list}
      data={zones}
      keyExtractor={(z) => String(z.id)}
      refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      ListHeaderComponent={<ErrorText>{error}</ErrorText>}
      ListEmptyComponent={
        loading ? null : (
          <Card>
            <Text style={[styles.title, { color: c.ink }]}>No safe zones yet</Text>
            <Text style={{ color: c.mute, fontSize: 16 }}>
              Add places like Home or School. You’ll get an alert when your child leaves or comes back.
            </Text>
          </Card>
        )
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push({ pathname: '/zones/edit', params: { id: String(item.id) } })}
          style={({ pressed }) => [
            styles.row,
            { backgroundColor: c.card, borderColor: c.line },
            pressed && { opacity: 0.7 },
          ]}
        >
          <View style={styles.rowText}>
            <Text style={[styles.title, { color: c.ink }]}>{item.name}</Text>
            <Text style={{ color: c.mute, fontSize: 15 }}>
              {item.radiusM} m · {stateText(item)}
            </Text>
          </View>
          <Switch
            value={item.enabled}
            onValueChange={(v) => toggle(item, v)}
            trackColor={{ true: c.primary }}
            accessibilityLabel={`Alerts for ${item.name}`}
          />
        </Pressable>
      )}
      ListFooterComponent={<Button title="Add safe zone" onPress={() => router.push('/zones/edit')} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  rowText: { flex: 1, gap: 2 },
  title: { fontSize: 18, fontWeight: '600' },
});
