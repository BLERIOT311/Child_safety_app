// Positions: the device sends them, the parent's app reads the latest.
const express = require('express');
const { insertLocation, getLatestLocation } = require('../db/locations');
const { requireDevice, requireUser, findOwnedDevice } = require('../middleware/auth');
const { checkGeofences } = require('../services/geofenceCheck');

const router = express.Router();

function isNumberInRange(value, min, max) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

// POST /locations  – the device sends { deviceId, lat, lng, recordedAt? }
// with the header X-Device-Key.
router.post('/', requireDevice, async (req, res, next) => {
  try {
    const { lat, lng, recordedAt } = req.body;

    if (!isNumberInRange(lat, -90, 90)) {
      return res.status(400).json({ error: 'lat must be a number between -90 and 90' });
    }
    if (!isNumberInRange(lng, -180, 180)) {
      return res.status(400).json({ error: 'lng must be a number between -180 and 180' });
    }
    if (recordedAt !== undefined && Number.isNaN(Date.parse(recordedAt))) {
      return res.status(400).json({ error: 'recordedAt must be an ISO date string' });
    }

    const saved = await insertLocation({ deviceId: req.device.id, lat, lng, recordedAt });

    // Check the safe zones. A problem here must not lose the position,
    // so errors are logged instead of returned to the device.
    try {
      await checkGeofences(req.device, saved);
    } catch (err) {
      console.error('Geofence check failed:', err);
    }

    res.status(201).json(saved);
  } catch (err) {
    next(err);
  }
});

// GET /locations/latest?deviceId=...  – the parent's app asks for the newest position
router.get('/latest', requireUser, async (req, res, next) => {
  try {
    const { deviceId } = req.query;
    if (typeof deviceId !== 'string' || deviceId.trim() === '') {
      return res.status(400).json({ error: 'deviceId query parameter is required' });
    }
    if (!(await findOwnedDevice(req.userId, deviceId.trim()))) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const latest = await getLatestLocation(deviceId.trim());
    if (!latest) {
      return res.status(404).json({ error: 'No location yet for this device' });
    }
    res.json(latest);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
