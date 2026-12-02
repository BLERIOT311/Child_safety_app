// The list of "left School" / "Back in School" events for the parent.
const express = require('express');
const { pool } = require('../db');
const { requireUser } = require('../middleware/auth');

const router = express.Router();
router.use(requireUser);

// GET /alerts?limit=30
router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 30, 1), 100);
    const { rows } = await pool.query(
      `SELECT a.*, d.name AS device_name FROM alerts a
       JOIN devices d ON d.id = a.device_id
       WHERE d.user_id = $1
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT $2`,
      [req.userId, limit]
    );
    res.json(
      rows.map((r) => ({
        id: Number(r.id),
        deviceId: r.device_id,
        deviceName: r.device_name,
        geofenceId: r.geofence_id === null ? null : Number(r.geofence_id),
        geofenceName: r.geofence_name,
        kind: r.kind,
        lat: r.lat,
        lng: r.lng,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    next(err);
  }
});

module.exports = router;
