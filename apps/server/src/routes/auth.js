// Parent accounts: register, log in, and "who am I".
const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const { signUserToken, requireUser } = require('../middleware/auth');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readCredentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  return { email, password };
}

// POST /auth/register  { email, password }
router.post('/register', async (req, res, next) => {
  try {
    const { email, password } = readCredentials(req.body);
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
    if (password.length > 72) return res.status(400).json({ error: 'Password must be at most 72 characters' });

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash) VALUES ($1, $2)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email`,
      [email, hash]
    );
    if (!rows[0]) return res.status(409).json({ error: 'An account with this email already exists' });

    const user = { id: Number(rows[0].id), email: rows[0].email };
    res.status(201).json({ token: signUserToken(user), user });
  } catch (err) {
    next(err);
  }
});

// POST /auth/login  { email, password }
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = readCredentials(req.body);
    const { rows } = await pool.query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
    const row = rows[0];
    // Same message whether the email or the password is wrong, so nobody can
    // find out which emails have accounts.
    if (!row || !(await bcrypt.compare(password, row.password_hash))) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }
    const user = { id: Number(row.id), email: row.email };
    res.json({ token: signUserToken(user), user });
  } catch (err) {
    next(err);
  }
});

// GET /auth/me
router.get('/me', requireUser, async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT id, email FROM users WHERE id = $1', [req.userId]);
    if (!rows[0]) return res.status(401).json({ error: 'Account not found' });
    res.json({ id: Number(rows[0].id), email: rows[0].email });
  } catch (err) {
    next(err);
  }
});

// DELETE /auth/me  { password }
// Deletes the account and everything linked to it (devices, positions,
// safe zones, alerts, push tokens). Google Play requires this.
router.delete('/me', requireUser, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const { rows } = await client.query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
    if (!rows[0]) return res.status(401).json({ error: 'Account not found' });
    if (!(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(403).json({ error: 'Wrong password' });
    }
    await client.query('BEGIN');
    // Positions are not linked to the device by a foreign key, so delete them first.
    await client.query('DELETE FROM locations WHERE device_id IN (SELECT id FROM devices WHERE user_id = $1)', [req.userId]);
    await client.query('DELETE FROM users WHERE id = $1', [req.userId]); // cascades to the rest
    await client.query('COMMIT');
    res.status(204).end();
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
