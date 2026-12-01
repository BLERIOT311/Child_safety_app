// Home screen: a map with the child's latest position.
// The file name "index" makes it the first screen (Expo Router).
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ChildMarker from '../components/ChildMarker';
import StatusCard from '../components/StatusCard';
import { DEVICE_ID, STALE_AFTER_MS } from '../services/config';
import { useLatestLocation } from '../services/useLatestLocation';

// Where the map starts before the first position arrives (zoomed-out view).
const START_REGION = { latitude: 20, longitude: 0, latitudeDelta: 100, longitudeDelta: 100 };
const CLOSE_ZOOM = { latitudeDelta: 0.01, longitudeDelta: 0.01 };

export default function MapScreen() {
  const mapRef = useRef(null);
  const centeredOnce = useRef(false);
  const insets = useSafeAreaInsets();
  const { location, error, loading, refresh } = useLatestLocation(DEVICE_ID);

  // Ticks every second so "12 s ago" stays current.
  const [now, setNow] = useState(Date.now());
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

  return (
    <View style={styles.screen}>
      <MapView ref={mapRef} style={StyleSheet.absoluteFill} initialRegion={START_REGION}>
        {location ? <ChildMarker location={location} stale={stale} /> : null}
      </MapView>
      <View style={[styles.cardWrap, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <StatusCard
          location={location}
          error={error}
          loading={loading}
          stale={stale}
          now={now}
          onCenter={centerOnChild}
          onRetry={refresh}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  cardWrap: { position: 'absolute', left: 16, right: 16, bottom: 0 },
});
