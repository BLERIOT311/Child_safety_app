// A parent's SafeTag devices (one per child).
const crypto = require('crypto');
const express = require('express');
const { pool } = require('../db');
const { requireUser, hashDeviceKey, newDeviceKey } = require('../middleware/auth');

const router = express.Router();
router.use(requireUser);

function toApi(row) {
  return { id: row.id, name: row.name, createdAt: row.created_at };
}

function readName(body) {
  return typeof body?.name === 'string' ? body.name.trim().slice(0, 40) : '';
}

// GET /devices
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, created_at FROM devices WHERE user_id = $1 ORDER BY created_at',
      [req.userId]
    );
    res.json(rows.map(toApi));
  } catch (err) {
    next(err);
  }
});

// POST /devices  { name }  → { id, name, key }
// The key is shown only once: it goes into the device firmware (or fake device).
router.post('/', async (req, res, next) => {
  try {
    const name = readName(req.body);
    if (!name) return res.status(400).json({ error: 'Give the device a name, e.g. your child’s name' });

    const id = `st-${crypto.randomBytes(4).toString('hex')}`;
    const key = newDeviceKey();
    const { rows } = await pool.query(
      'INSERT INTO devices (id, user_id, name, key_hash) VALUES ($1, $2, $3, $4) RETURNING id, name, created_at',
      [id, req.userId, name, hashDeviceKey(key)]
    );
    res.status(201).json({ ...toApi(rows[0]), key });
  } catch (err) {
    next(err);
  }
});

// PATCH /devices/:id  { name }
router.patch('/:id', async (req, res, next) => {
  try {
    const name = readName(req.body);
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const { rows } = await pool.query(
      'UPDATE devices SET name = $1 WHERE id = $2 AND user_id = $3 RETURNING id, name, created_at',
      [name, req.params.id, req.userId]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Device not found' });
    res.json(toApi(rows[0]));
  } catch (err) {
    next(err);
  }
});

// POST /devices/:id/key  → { id, key }  (makes a new key; the old one stops working)
router.post('/:id/key', async (req, res, next) => {
  try {
    const key = newDeviceKey();
    const { rowCount } = await pool.query('UPDATE devices SET key_hash = $1 WHERE id = $2 AND user_id = $3', [
      hashDeviceKey(key),
      req.params.id,
      req.userId,
    ]);
    if (!rowCount) return res.status(404).json({ error: 'Device not found' });
    res.json({ id: req.params.id, key });
  } catch (err) {
    next(err);
  }
});

// DELETE /devices/:id  (also deletes its zones and alerts)
router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM devices WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.userId,
    ]);
    if (!rowCount) return res.status(404).json({ error: 'Device not found' });
    await pool.query('DELETE FROM locations WHERE device_id = $1', [req.params.id]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
