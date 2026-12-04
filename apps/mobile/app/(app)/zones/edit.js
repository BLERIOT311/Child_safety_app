// Create or edit a safe zone: tap the map to place it, drag the pin to move
// it, use the slider to change its size.
import Slider from '@react-native-community/slider';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useTheme } from '../../../components/theme';
import { Button, ErrorText, Field } from '../../../components/ui';
import ZoneCircle from '../../../components/ZoneCircle';
import {
  createGeofence,
  deleteGeofence,
  getGeofences,
  getLatestLocation,
  updateGeofence,
} from '../../../services/api';
import { MAX_RADIUS_M, MIN_RADIUS_M } from '../../../services/config';
import { useDevice } from '../../../services/device';

const WORLD = { latitude: 20, longitude: 0, latitudeDelta: 100, longitudeDelta: 100 };

// A map view that fits a circle of this radius with some space around it.
function regionFor(lat, lng, radiusM) {
  const delta = Math.max((radiusM * 3) / 111320, 0.005);
  return { latitude: lat, longitude: lng, latitudeDelta: delta, longitudeDelta: delta };
}

export default function EditZoneScreen() {
  const c = useTheme();
  const { id } = useLocalSearchParams();
  const editing = Boolean(id);
  const { device } = useDevice();
  const mapRef = useRef(null);

  const [name, setName] = useState('');
  const [center, setCenter] = useState(null); // { lat, lng }
  const [radiusM, setRadiusM] = useState(200);
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Load the zone being edited, or start near the child's last position.
  useEffect(() => {
    if (!device) return;
    (async () => {
      try {
        if (editing) {
          const zone = (await getGeofences(device.id)).find((z) => String(z.id) === String(id));
          if (!zone) return setError('This safe zone no longer exists');
          setName(zone.name);
          setCenter({ lat: zone.lat, lng: zone.lng });
          setRadiusM(zone.radiusM);
          setEnabled(zone.enabled);
          mapRef.current?.animateToRegion(regionFor(zone.lat, zone.lng, zone.radiusM), 400);
        } else {
          const last = await getLatestLocation(device.id);
          if (last) mapRef.current?.animateToRegion(regionFor(last.lat, last.lng, 200), 400);
        }
      } catch (err) {
        setError(err.message);
      }
    })();
  }, [device, editing, id]);

  const place = (coordinate) => setCenter({ lat: coordinate.latitude, lng: coordinate.longitude });

  const save = async () => {
    if (!name.trim()) return setError('Give the zone a name, like School or Home');
    if (!center) return setError('Tap the map to place the zone');
    setBusy(true);
    setError(null);
    try {
      const zone = { name: name.trim(), lat: center.lat, lng: center.lng, radiusM: Math.round(radiusM), enabled };
      if (editing) await updateGeofence(id, zone);
      else await createGeofence({ ...zone, deviceId: device.id });
      router.back();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const remove = () => {
    Alert.alert('Delete safe zone?', `“${name}” and its alerts will stop.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteGeofence(id);
            router.back();
          } catch (err) {
            setError(err.message);
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: editing ? 'Edit safe zone' : 'New safe zone' }} />
      <View style={styles.mapBox}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={WORLD}
          onPress={(e) => place(e.nativeEvent.coordinate)}
        >
          {center ? (
            <>
              <ZoneCircle lat={center.lat} lng={center.lng} radiusM={radiusM} enabled={enabled} />
              <Marker
                coordinate={{ latitude: center.lat, longitude: center.lng }}
                draggable
                onDragEnd={(e) => place(e.nativeEvent.coordinate)}
                pinColor={c.primary}
              />
            </>
          ) : null}
        </MapView>
        {!center ? (
          <View style={[styles.hint, { backgroundColor: c.card }]}>
            <Text style={{ color: c.ink, fontSize: 15 }}>Tap the map to place the zone</Text>
          </View>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Field label="Name" value={name} onChangeText={setName} placeholder="School" maxLength={40} />

        <View style={styles.sliderRow}>
          <Text style={[styles.label, { color: c.mute }]}>Size</Text>
          <Text style={[styles.value, { color: c.ink }]}>{Math.round(radiusM)} m</Text>
        </View>
        <Slider
          minimumValue={MIN_RADIUS_M}
          maximumValue={MAX_RADIUS_M}
          step={10}
          value={radiusM}
          onValueChange={setRadiusM}
          minimumTrackTintColor={c.primary}
          thumbTintColor={c.primary}
          accessibilityLabel="Zone size in metres"
        />

        <View style={styles.sliderRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.value, { color: c.ink }]}>Alerts on</Text>
            <Text style={{ color: c.mute, fontSize: 14 }}>Turn off to pause, e.g. during holidays</Text>
          </View>
          <Switch value={enabled} onValueChange={setEnabled} trackColor={{ true: c.primary }} />
        </View>

        <ErrorText>{error}</ErrorText>
        <Button title={editing ? 'Save changes' : 'Save safe zone'} onPress={save} busy={busy} />
        {editing ? <Button title="Delete safe zone" kind="dangerOutline" onPress={remove} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  mapBox: { height: '45%', minHeight: 240 },
  hint: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  form: { padding: 16, gap: 14 },
  sliderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { fontSize: 14, fontWeight: '500' },
  value: { fontSize: 17, fontWeight: '600' },
});
