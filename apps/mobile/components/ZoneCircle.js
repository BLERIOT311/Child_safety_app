// A safe zone drawn on the map. Paused zones are grey.
import { Circle } from 'react-native-maps';
import { useTheme } from './theme';

export default function ZoneCircle({ lat, lng, radiusM, enabled = true }) {
  const c = useTheme();
  return (
    <Circle
      center={{ latitude: lat, longitude: lng }}
      radius={radiusM}
      strokeWidth={2}
      strokeColor={enabled ? c.zoneLine : c.zoneOffLine}
      fillColor={enabled ? c.zoneFill : c.zoneOffFill}
    />
  );
}
