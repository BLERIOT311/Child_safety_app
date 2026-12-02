// Distance between two points on Earth, in metres (haversine formula).
const EARTH_RADIUS_M = 6371000;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function distanceMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

// GPS jumps around by a few metres. Without a margin, a child standing at the
// edge of a zone would trigger "left" / "back" alerts over and over.
// The margin is 10% of the radius, at most 20 m.
function marginMeters(radiusM) {
  return Math.min(20, radiusM * 0.1);
}

// Decides the new state. Returns true (inside), false (outside),
// or the previous value when the point is inside the margin band.
function nextInsideState(previous, distanceM, radiusM) {
  if (previous === null || previous === undefined) return distanceM <= radiusM;
  const margin = marginMeters(radiusM);
  if (previous && distanceM > radiusM + margin) return false;
  if (!previous && distanceM < radiusM - margin) return true;
  return previous;
}

module.exports = { distanceMeters, marginMeters, nextInsideState };
