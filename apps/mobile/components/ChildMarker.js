// The pin that shows where the child is.
import { StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

export default function ChildMarker({ location, stale, name }) {
  return (
    <Marker
      coordinate={{ latitude: location.lat, longitude: location.lng }}
      title={name || 'Your child'}
      description={`Last seen ${new Date(location.recordedAt).toLocaleTimeString()}`}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={false}
    >
      <View style={[styles.halo, stale && styles.haloStale]}>
        <View style={[styles.dot, stale && styles.dotStale]} />
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  halo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(18, 64, 224, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloStale: { backgroundColor: 'rgba(110, 110, 120, 0.25)' },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#1240e0',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  dotStale: { backgroundColor: '#6e6e78' },
});
