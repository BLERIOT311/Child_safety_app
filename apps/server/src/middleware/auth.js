// Checks who is calling: a logged-in parent (JWT) or a device (device key).
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random string of at least 32 characters');
  }
  return secret;
}

function signUserToken(user) {
  return jwt.sign({ sub: String(user.id) }, jwtSecret(), { expiresIn: '30d' });
}

// For parent routes. Expects the header: Authorization: Bearer <token>
function requireUser(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Login required' });
  }
  try {
    const payload = jwt.verify(token, jwtSecret());
    req.userId = Number(payload.sub);
    next();
  } catch {
    res.status(401).json({ error: 'Session expired, please log in again' });
  }
}

function hashDeviceKey(key) {
  return crypto.createHash('sha256').update(key).digest('hex');
}

function newDeviceKey() {
  return crypto.randomBytes(24).toString('base64url');
}

// For the device route. Expects the header: X-Device-Key: <key>
// and the deviceId in the JSON body.
async function requireDevice(req, res, next) {
  try {
    const key = req.get('x-device-key');
    const deviceId = req.body?.deviceId;
    if (!key || typeof deviceId !== 'string') {
      return res.status(401).json({ error: 'Device key required' });
    }
    const { rows } = await pool.query('SELECT id, user_id, name, key_hash FROM devices WHERE id = $1', [deviceId]);
    const device = rows[0];
    const given = Buffer.from(hashDeviceKey(key), 'hex');
    const stored = device ? Buffer.from(device.key_hash, 'hex') : null;
    if (!stored || stored.length !== given.length || !crypto.timingSafeEqual(given, stored)) {
      return res.status(401).json({ error: 'Unknown device or wrong key' });
    }
    req.device = { id: device.id, userId: Number(device.user_id), name: device.name };
    next();
  } catch (err) {
    next(err);
  }
}

// Returns the device if it belongs to this parent, otherwise null.
async function findOwnedDevice(userId, deviceId) {
  const { rows } = await pool.query('SELECT id, name FROM devices WHERE id = $1 AND user_id = $2', [deviceId, userId]);
  return rows[0] || null;
}

module.exports = { signUserToken, requireUser, requireDevice, hashDeviceKey, newDeviceKey, findOwnedDevice, jwtSecret };
