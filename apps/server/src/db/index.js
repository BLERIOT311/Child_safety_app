// Database connection shared by the whole server.
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
}

// A pool keeps a few connections open and reuses them.
// Set DATABASE_SSL=1 when the database is reached over the internet
// (e.g. Render's "External Database URL"); internal URLs don't need it.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === '1' ? { rejectUnauthorized: false } : undefined,
  max: Number(process.env.DATABASE_POOL_SIZE) || 10,
});

module.exports = { pool };
