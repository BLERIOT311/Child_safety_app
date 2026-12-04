// Builds the Express app (all routes). index.js starts it; tests import it.
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { pool } = require('./db');

function createApp() {
  const app = express();

  // Render/Railway put a proxy in front of the server; this lets Express see
  // the real visitor IP (needed for the login limit below).
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(express.json({ limit: '20kb' })); // lets us read JSON request bodies

  // Quick check that the server and database are alive.
  app.get('/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ ok: true });
    } catch {
      res.status(503).json({ ok: false, error: 'database unreachable' });
    }
  });

  // Stop password guessing: after too many failed logins/sign-ups from one
  // IP address, block it for 15 minutes. Successful ones don't count.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AUTH_FAILURE_LIMIT) || 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many failed attempts. Try again in 15 minutes.' },
  });
  app.use(['/auth/login', '/auth/register'], authLimiter);

  app.use('/auth', require('./routes/auth'));
  app.use('/devices', require('./routes/devices'));
  app.use('/locations', require('./routes/locations'));
  app.use('/geofences', require('./routes/geofences'));
  app.use('/alerts', require('./routes/alerts'));
  app.use('/push-tokens', require('./routes/pushTokens'));
  app.use('/', require('./routes/pages')); // /privacy and /delete-account web pages

  // Unknown address
  app.use((req, res) => res.status(404).json({ error: 'Not found' }));

  // Any error not handled above ends up here.
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Body must be valid JSON' });
    }
    if (err.code === '22P02') {
      // PostgreSQL "invalid input", e.g. /geofences/abc
      return res.status(400).json({ error: 'Invalid id' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
