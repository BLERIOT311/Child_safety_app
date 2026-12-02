-- Phase 4: parents, their devices, safe zones, alerts and phones for push.

-- A parent account. Passwords are stored as bcrypt hashes, never in plain text.
CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,  -- always stored in lowercase
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A SafeTag device, owned by one parent. The device proves who it is with a
-- secret key; only a SHA-256 hash of that key is stored here.
CREATE TABLE IF NOT EXISTS devices (
  id         TEXT PRIMARY KEY,          -- e.g. "st-3f9a1c2b"
  user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,             -- the child's name, e.g. "Ama"
  key_hash   TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS devices_user_idx ON devices (user_id);

-- A safe zone: a circle on the map.
CREATE TABLE IF NOT EXISTS geofences (
  id               BIGSERIAL PRIMARY KEY,
  device_id        TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  lat              DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng              DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN -180 AND 180),
  radius_m         INTEGER NOT NULL CHECK (radius_m BETWEEN 50 AND 1000),
  enabled          BOOLEAN NOT NULL DEFAULT true,
  inside           BOOLEAN,             -- last known state; NULL = not known yet
  state_changed_at TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS geofences_device_idx ON geofences (device_id);

-- Every "left" / "back in" event, so the app can show a list of alerts.
CREATE TABLE IF NOT EXISTS alerts (
  id            BIGSERIAL PRIMARY KEY,
  device_id     TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  geofence_id   BIGINT REFERENCES geofences(id) ON DELETE SET NULL,
  geofence_name TEXT NOT NULL,          -- kept even if the zone is deleted later
  kind          TEXT NOT NULL CHECK (kind IN ('exit', 'enter')),
  lat           DOUBLE PRECISION NOT NULL,
  lng           DOUBLE PRECISION NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS alerts_device_created_idx ON alerts (device_id, created_at DESC);

-- Expo push tokens: one per phone where the parent is logged in.
CREATE TABLE IF NOT EXISTS push_tokens (
  token      TEXT PRIMARY KEY,
  user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS push_tokens_user_idx ON push_tokens (user_id);
