// The app registers the phone's Expo push token here after login,
// and removes it on logout.
const express = require('express');
const { pool } = require('../db');
const { requireUser } = require('../middleware/auth');

const router = express.Router();
router.use(requireUser);

const TOKEN_RE = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;

// POST /push-tokens  { token }
router.post('/', async (req, res, next) => {
  try {
    const token = req.body?.token;
    if (typeof token !== 'string' || !TOKEN_RE.test(token)) {
      return res.status(400).json({ error: 'token must be an Expo push token' });
    }
    // If the phone was used by another account before, it now belongs to this one.
    await pool.query(
      `INSERT INTO push_tokens (token, user_id) VALUES ($1, $2)
       ON CONFLICT (token) DO UPDATE SET user_id = EXCLUDED.user_id, created_at = now()`,
      [token, req.userId]
    );
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// DELETE /push-tokens  { token }
router.delete('/', async (req, res, next) => {
  try {
    const token = req.body?.token;
    if (typeof token !== 'string') return res.status(400).json({ error: 'token is required' });
    await pool.query('DELETE FROM push_tokens WHERE token = $1 AND user_id = $2', [token, req.userId]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
