// Home screen: a map with the child's latest position and the safe zones.
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ChildMarker from '../../components/ChildMarker';
import StatusCard from '../../components/StatusCard';
import { useTheme } from '../../components/theme';
import { Button, Card } from '../../components/ui';
import ZoneCircle from '../../components/ZoneCircle';
import { getGeofences } from '../../services/api';
import { STALE_AFTER_MS } from '../../services/config';
import { useDevice } from '../../services/device';
import { useLatestLocation } from '../../services/useLatestLocation';

// Where the map starts before the first position arrives (zoomed-out view).
const START_REGION = { latitude: 20, longitude: 0, latitudeDelta: 100, longitudeDelta: 100 };
const CLOSE_ZOOM = { latitudeDelta: 0.01, longitudeDelta: 0.01 };

export default function MapScreen() {
  const c = useTheme();
  const mapRef = useRef(null);
  const centeredOnce = useRef(false);
  const insets = useSafeAreaInsets();
  const { device, loading: deviceLoading, error: deviceError, reload } = useDevice();
  const { location, error, loading, refresh } = useLatestLocation(device?.id);
  const [zones, setZones] = useState([]);

  // Reload the zones each time this screen is shown (e.g. after editing one)
  // and after each new position, so "Inside School" stays up to date.
  const loadZones = useCallback(() => {
    if (!device) return;
    getGeofences(device.id).then(setZones).catch(() => {});
  }, [device]);
  useFocusEffect(loadZones);
  useEffect(loadZones, [loadZones, location?.id]);

  // Ticks every second so "12 s ago" stays current.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const stale = location ? now - new Date(location.recordedAt).getTime() > STALE_AFTER_MS : false;

  const centerOnChild = () => {
    if (!location) return;
    mapRef.current?.animateToRegion({ latitude: location.lat, longitude: location.lng, ...CLOSE_ZOOM }, 600);
  };

  // Zoom in on the child the first time a position arrives.
  useEffect(() => {
    if (location && !centeredOnce.current) {
      centeredOnce.current = true;
      centerOnChild();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  const header = (
    <Stack.Screen
      options={{
        title: device ? device.name : 'SafeTag',
        headerRight: () => (
          <Pressable onPress={() => router.push('/settings')} hitSlop={12} accessibilityRole="button">
            <Text style={{ color: c.primary, fontSize: 16, fontWeight: '600' }}>Settings</Text>
          </Pressable>
        ),
      }}
    />
  );

  // No device yet: ask the parent to add one.
  if (!device && !deviceLoading) {
    return (
      <View style={[styles.empty, { backgroundColor: c.bg }]}>
        {header}
        <Card>
          <Text style={[styles.emptyTitle, { color: c.ink }]}>
            {deviceError ? 'Can’t reach the server' : 'Add your child’s SafeTag'}
          </Text>
          <Text style={{ color: c.mute, fontSize: 16 }}>
            {deviceError || 'Give it your child’s name. You’ll get a device ID and key to put in the SafeTag.'}
          </Text>
          {deviceError ? (
            <Button title="Try again" onPress={reload} />
          ) : (
            <Button title="Add SafeTag" onPress={() => router.push('/add-device')} />
          )}
        </Card>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {header}
      <MapView ref={mapRef} style={StyleSheet.absoluteFill} initialRegion={START_REGION}>
        {zones.map((z) => (
          <ZoneCircle key={z.id} lat={z.lat} lng={z.lng} radiusM={z.radiusM} enabled={z.enabled} />
        ))}
        {location ? <ChildMarker location={location} stale={stale} name={device?.name} /> : null}
      </MapView>
      <View style={[styles.cardWrap, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <StatusCard
          location={location}
          error={error}
          loading={loading || deviceLoading}
          stale={stale}
          now={now}
          zones={zones}
          onCenter={centerOnChild}
          onRetry={refresh}
        />
        <View style={styles.actions}>
          <View style={[styles.action, { backgroundColor: c.card }]}>
            <Button title="Safe zones" kind="secondary" onPress={() => router.push('/zones')} />
          </View>
          <View style={[styles.action, { backgroundColor: c.card }]}>
            <Button title="Alerts" kind="secondary" onPress={() => router.push('/alerts')} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  cardWrap: { position: 'absolute', left: 16, right: 16, bottom: 0, gap: 10 },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1, borderRadius: 10, overflow: 'hidden' },
  empty: { flex: 1, padding: 16, justifyContent: 'center' },
  emptyTitle: { fontSize: 22, fontWeight: '700' },
});
