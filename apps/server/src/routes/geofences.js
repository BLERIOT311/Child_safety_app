// Safe zones: circles on the map, created by the parent.
const express = require('express');
const { pool } = require('../db');
const { requireUser, findOwnedDevice } = require('../middleware/auth');

const router = express.Router();
router.use(requireUser);

const MIN_RADIUS = 50;
const MAX_RADIUS = 1000;

function toApi(row) {
  return {
    id: Number(row.id),
    deviceId: row.device_id,
    name: row.name,
    lat: row.lat,
    lng: row.lng,
    radiusM: row.radius_m,
    enabled: row.enabled,
    inside: row.inside, // true, false, or null when not known yet
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Checks the fields that were sent. Returns { error } or { values }.
// With partial = true (PATCH), missing fields are allowed.
function validate(body, partial) {
  const values = {};
  const b = body ?? {};

  if (b.name !== undefined || !partial) {
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    if (!name || name.length > 40) return { error: 'Name is required (up to 40 characters)' };
    values.name = name;
  }
  if (b.lat !== undefined || !partial) {
    if (typeof b.lat !== 'number' || !(b.lat >= -90 && b.lat <= 90)) return { error: 'lat must be between -90 and 90' };
    values.lat = b.lat;
  }
  if (b.lng !== undefined || !partial) {
    if (typeof b.lng !== 'number' || !(b.lng >= -180 && b.lng <= 180)) return { error: 'lng must be between -180 and 180' };
    values.lng = b.lng;
  }
  if (b.radiusM !== undefined || !partial) {
    if (!Number.isInteger(b.radiusM) || b.radiusM < MIN_RADIUS || b.radiusM > MAX_RADIUS) {
      return { error: `radiusM must be a whole number from ${MIN_RADIUS} to ${MAX_RADIUS}` };
    }
    values.radiusM = b.radiusM;
  }
  if (b.enabled !== undefined) {
    if (typeof b.enabled !== 'boolean') return { error: 'enabled must be true or false' };
    values.enabled = b.enabled;
  }
  return { values };
}

// GET /geofences?deviceId=...
router.get('/', async (req, res, next) => {
  try {
    const params = [req.userId];
    let filter = '';
    if (typeof req.query.deviceId === 'string') {
      params.push(req.query.deviceId);
      filter = 'AND g.device_id = $2';
    }
    const { rows } = await pool.query(
      `SELECT g.* FROM geofences g JOIN devices d ON d.id = g.device_id
       WHERE d.user_id = $1 ${filter}
       ORDER BY g.created_at`,
      params
    );
    res.json(rows.map(toApi));
  } catch (err) {
    next(err);
  }
});

// POST /geofences  { deviceId, name, lat, lng, radiusM, enabled? }
router.post('/', async (req, res, next) => {
  try {
    const { error, values } = validate(req.body, false);
    if (error) return res.status(400).json({ error });
    const deviceId = req.body.deviceId;
    if (typeof deviceId !== 'string' || !(await findOwnedDevice(req.userId, deviceId))) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const { rows } = await pool.query(
      `INSERT INTO geofences (device_id, name, lat, lng, radius_m, enabled)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [deviceId, values.name, values.lat, values.lng, values.radiusM, values.enabled ?? true]
    );
    res.status(201).json(toApi(rows[0]));
  } catch (err) {
    next(err);
  }
});

// PATCH /geofences/:id  { name?, lat?, lng?, radiusM?, enabled? }
router.patch('/:id', async (req, res, next) => {
  try {
    const { error, values } = validate(req.body, true);
    if (error) return res.status(400).json({ error });
    if (Object.keys(values).length === 0) return res.status(400).json({ error: 'Nothing to change' });

    // If the circle moved, changed size, or was switched on/off, forget the
    // old inside/outside state so the next position doesn't cause a false alert.
    const resetsState = ['lat', 'lng', 'radiusM', 'enabled'].some((k) => k in values);

    const { rows } = await pool.query(
      `UPDATE geofences g SET
         name     = COALESCE($3, g.name),
         lat      = COALESCE($4, g.lat),
         lng      = COALESCE($5, g.lng),
         radius_m = COALESCE($6, g.radius_m),
         enabled  = COALESCE($7, g.enabled),
         inside   = CASE WHEN $8 THEN NULL ELSE g.inside END,
         updated_at = now()
       FROM devices d
       WHERE g.id = $1 AND d.id = g.device_id AND d.user_id = $2
       RETURNING g.*`,
      [
        req.params.id,
        req.userId,
        values.name ?? null,
        values.lat ?? null,
        values.lng ?? null,
        values.radiusM ?? null,
        values.enabled ?? null,
        resetsState,
      ]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Safe zone not found' });
    res.json(toApi(rows[0]));
  } catch (err) {
    next(err);
  }
});

// DELETE /geofences/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query(
      `DELETE FROM geofences g USING devices d
       WHERE g.id = $1 AND d.id = g.device_id AND d.user_id = $2`,
      [req.params.id, req.userId]
    );
    if (!rowCount) return res.status(404).json({ error: 'Safe zone not found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
