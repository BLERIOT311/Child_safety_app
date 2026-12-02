// Runs every time a device sends a position: is the child inside or outside
// each active safe zone, and did that change since last time?
const { pool } = require('../db');
const { getLatestLocation } = require('../db/locations');
const { distanceMeters, nextInsideState } = require('./geo');
const { sendPushToUser } = require('./push');

function formatTime(date) {
  // Alerts show the parent's local time. Set ALERT_TIMEZONE in .env,
  // e.g. Africa/Abidjan or Europe/Paris.
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: process.env.ALERT_TIMEZONE || 'UTC',
  }).format(date);
}

function alertText(kind, childName, zoneName, at) {
  const time = formatTime(at);
  return kind === 'exit'
    ? { title: `${childName} left ${zoneName}`, body: `${childName} left ${zoneName} at ${time}` }
    : { title: `Back in ${zoneName}`, body: `${childName} arrived back in ${zoneName} at ${time}` };
}

async function checkGeofences(device, location) {
  // A device may send old positions late (after losing signal). Only the
  // newest position decides the current state.
  const latest = await getLatestLocation(device.id);
  if (!latest || latest.id !== location.id) return [];

  const { rows: zones } = await pool.query(
    'SELECT id, name, lat, lng, radius_m, inside FROM geofences WHERE device_id = $1 AND enabled = true',
    [device.id]
  );

  const fired = [];
  for (const zone of zones) {
    const distance = distanceMeters(zone.lat, zone.lng, location.lat, location.lng);
    const inside = nextInsideState(zone.inside, distance, zone.radius_m);
    if (inside === zone.inside) continue;

    // Only update if nobody else changed it meanwhile (two positions arriving
    // at the same time must not send the same alert twice).
    const { rowCount } = await pool.query(
      `UPDATE geofences SET inside = $2, state_changed_at = now()
       WHERE id = $1 AND inside IS NOT DISTINCT FROM $3`,
      [zone.id, inside, zone.inside]
    );
    if (!rowCount) continue;

    // The first position after a zone is created/edited only sets the state.
    if (zone.inside === null) continue;

    const kind = inside ? 'enter' : 'exit';
    const at = new Date(location.recordedAt);
    await pool.query(
      `INSERT INTO alerts (device_id, geofence_id, geofence_name, kind, lat, lng, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [device.id, zone.id, zone.name, kind, location.lat, location.lng, at]
    );

    const text = alertText(kind, device.name, zone.name, at);
    fired.push({ kind, zoneId: Number(zone.id), ...text });

    // Don't make the device wait for the push service.
    sendPushToUser(device.userId, {
      ...text,
      data: { type: 'geofence', kind, deviceId: device.id, geofenceId: Number(zone.id) },
    }).catch((err) => console.error('Push failed:', err.message));
  }
  return fired;
}

module.exports = { checkGeofences, alertText, formatTime };
