// End-to-end tests of the API against a real PostgreSQL database.
// Run: npm test   (uses DATABASE_URL from .env; run `npm run migrate` first)
require('dotenv').config();
process.env.JWT_SECRET ||= 'test-secret-that-is-at-least-32-characters-long';
process.env.ALERT_TIMEZONE = 'UTC';
process.env.AUTH_FAILURE_LIMIT = '8';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { pool } = require('../src/db');
const { setPushTransport } = require('../src/services/push');
const { distanceMeters, nextInsideState } = require('../src/services/geo');
const { deleteOldData } = require('../src/services/cleanup');

const sentPushes = [];
setPushTransport(async (messages) => {
  sentPushes.push(...messages);
  return messages.map(() => ({ status: 'ok', id: 'test' }));
});

let server;
let base;

test.before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => {
  server.close();
  await pool.end();
});

async function call(method, path, { token, body, headers = {} } = {}) {
  const h = { ...headers };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

// Pushes are sent in the background; wait a moment for them to arrive.
async function settle() {
  await new Promise((r) => setTimeout(r, 150));
}

const uniqueEmail = () => `parent-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`;

async function newParent() {
  const email = uniqueEmail();
  const r = await call('POST', '/auth/register', { body: { email, password: 'correct-horse' } });
  assert.equal(r.status, 201);
  return { email, token: r.body.token, userId: r.body.user.id };
}

async function newDevice(token, name = 'Ama') {
  const r = await call('POST', '/devices', { token, body: { name } });
  assert.equal(r.status, 201);
  return r.body; // { id, name, key }
}

function sendPosition(device, lat, lng, recordedAt) {
  return call('POST', '/locations', {
    headers: { 'X-Device-Key': device.key },
    body: { deviceId: device.id, lat, lng, recordedAt },
  });
}

// ~0.0009° of latitude is about 100 m
const SCHOOL = { lat: 5.36, lng: -4.0083 };
const metresNorth = (m) => SCHOOL.lat + m / 111320;

test('geo: distance and edge margin', () => {
  const d = distanceMeters(SCHOOL.lat, SCHOOL.lng, metresNorth(100), SCHOOL.lng);
  assert.ok(Math.abs(d - 100) < 0.5, `expected ~100 m, got ${d}`);
  assert.equal(nextInsideState(null, 90, 100), true);
  assert.equal(nextInsideState(true, 105, 100), true); // within the 10 m margin: no change
  assert.equal(nextInsideState(true, 111, 100), false);
  assert.equal(nextInsideState(false, 95, 100), false);
  assert.equal(nextInsideState(false, 89, 100), true);
});

test('auth: register, login, me, and bad input', async () => {
  const { email, token } = await newParent();
  assert.equal((await call('GET', '/auth/me', { token })).body.email, email);
  assert.equal((await call('POST', '/auth/register', { body: { email, password: 'another-pass' } })).status, 409);
  assert.equal((await call('POST', '/auth/register', { body: { email: 'nope', password: 'longenough' } })).status, 400);
  assert.equal((await call('POST', '/auth/register', { body: { email: uniqueEmail(), password: 'short' } })).status, 400);

  const login = await call('POST', '/auth/login', { body: { email: email.toUpperCase(), password: 'correct-horse' } });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);
  assert.equal((await call('POST', '/auth/login', { body: { email, password: 'wrong-password' } })).status, 401);
  assert.equal((await call('GET', '/auth/me')).status, 401);
  assert.equal((await call('GET', '/auth/me', { token: 'garbage' })).status, 401);
});

test('locations: device key required, parents only see their own device', async () => {
  const parent = await newParent();
  const device = await newDevice(parent.token);

  const noKey = await call('POST', '/locations', { body: { deviceId: device.id, lat: 1, lng: 1 } });
  assert.equal(noKey.status, 401);
  const wrongKey = await call('POST', '/locations', {
    headers: { 'X-Device-Key': 'wrong' },
    body: { deviceId: device.id, lat: 1, lng: 1 },
  });
  assert.equal(wrongKey.status, 401);
  assert.equal((await sendPosition(device, 200, 1)).status, 400);

  assert.equal((await sendPosition(device, SCHOOL.lat, SCHOOL.lng)).status, 201);
  const latest = await call('GET', `/locations/latest?deviceId=${device.id}`, { token: parent.token });
  assert.equal(latest.status, 200);
  assert.equal(latest.body.lat, SCHOOL.lat);

  const stranger = await newParent();
  assert.equal((await call('GET', `/locations/latest?deviceId=${device.id}`, { token: stranger.token })).status, 404);
  assert.equal((await call('GET', `/locations/latest?deviceId=${device.id}`)).status, 401);
});

test('geofences: create, edit, toggle, delete, ownership', async () => {
  const parent = await newParent();
  const device = await newDevice(parent.token);
  const stranger = await newParent();

  const bad = await call('POST', '/geofences', {
    token: parent.token,
    body: { deviceId: device.id, name: 'School', ...SCHOOL, radiusM: 20 },
  });
  assert.equal(bad.status, 400);
  const notMine = await call('POST', '/geofences', {
    token: stranger.token,
    body: { deviceId: device.id, name: 'School', ...SCHOOL, radiusM: 100 },
  });
  assert.equal(notMine.status, 404);

  const created = await call('POST', '/geofences', {
    token: parent.token,
    body: { deviceId: device.id, name: 'School', ...SCHOOL, radiusM: 100 },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.enabled, true);
  const id = created.body.id;

  const renamed = await call('PATCH', `/geofences/${id}`, { token: parent.token, body: { name: 'Lycée', radiusM: 300 } });
  assert.equal(renamed.body.name, 'Lycée');
  assert.equal(renamed.body.radiusM, 300);
  const off = await call('PATCH', `/geofences/${id}`, { token: parent.token, body: { enabled: false } });
  assert.equal(off.body.enabled, false);
  assert.equal((await call('PATCH', `/geofences/${id}`, { token: stranger.token, body: { name: 'x' } })).status, 404);

  const list = await call('GET', `/geofences?deviceId=${device.id}`, { token: parent.token });
  assert.equal(list.body.length, 1);
  assert.equal((await call('GET', '/geofences', { token: stranger.token })).body.length, 0);

  assert.equal((await call('DELETE', `/geofences/${id}`, { token: stranger.token })).status, 404);
  assert.equal((await call('DELETE', `/geofences/${id}`, { token: parent.token })).status, 204);
  assert.equal((await call('PATCH', '/geofences/abc', { token: parent.token, body: { name: 'x' } })).status, 400);
});

test('alerts: leaving and coming back sends one push each', async () => {
  const parent = await newParent();
  const device = await newDevice(parent.token, 'Ama');
  const token = 'ExponentPushToken[test-' + Date.now() + ']';
  assert.equal((await call('POST', '/push-tokens', { token: parent.token, body: { token } })).status, 204);
  assert.equal((await call('POST', '/push-tokens', { token: parent.token, body: { token: 'nope' } })).status, 400);

  const zone = await call('POST', '/geofences', {
    token: parent.token,
    body: { deviceId: device.id, name: 'School', ...SCHOOL, radiusM: 100 },
  });
  const mine = () => sentPushes.filter((m) => m.to === token);

  const t = (min) => new Date(Date.UTC(2026, 11, 2, 10, min)).toISOString();
  await sendPosition(device, metresNorth(10), SCHOOL.lng, t(30)); // first fix: inside, no alert
  await sendPosition(device, metresNorth(105), SCHOOL.lng, t(31)); // edge wobble: no alert
  await settle();
  assert.equal(mine().length, 0);

  await sendPosition(device, metresNorth(250), SCHOOL.lng, t(42)); // left
  await settle();
  assert.equal(mine().length, 1);
  assert.equal(mine()[0].body, 'Ama left School at 10:42');

  await sendPosition(device, metresNorth(300), SCHOOL.lng, t(43)); // still outside
  await sendPosition(device, metresNorth(400), SCHOOL.lng, t(20)); // late, old position: ignored
  await settle();
  assert.equal(mine().length, 1);

  await sendPosition(device, metresNorth(5), SCHOOL.lng, t(50)); // back
  await settle();
  assert.equal(mine().length, 2);
  assert.equal(mine()[1].title, 'Back in School');

  const alerts = await call('GET', '/alerts', { token: parent.token });
  assert.deepEqual(alerts.body.map((a) => a.kind), ['enter', 'exit']);
  assert.equal(alerts.body[0].geofenceId, zone.body.id);

  // Paused zone: no alerts
  await call('PATCH', `/geofences/${zone.body.id}`, { token: parent.token, body: { enabled: false } });
  await sendPosition(device, metresNorth(500), SCHOOL.lng, t(55));
  await settle();
  assert.equal(mine().length, 2);

  // Moving the zone resets its state: the next position doesn't alert
  await call('PATCH', `/geofences/${zone.body.id}`, {
    token: parent.token,
    body: { enabled: true, lat: metresNorth(500), lng: SCHOOL.lng },
  });
  await sendPosition(device, SCHOOL.lat, SCHOOL.lng, t(58));
  await settle();
  assert.equal(mine().length, 2);
});

test('devices: list, rename, new key, delete', async () => {
  const parent = await newParent();
  const device = await newDevice(parent.token, 'Kofi');
  assert.match(device.id, /^st-[0-9a-f]{8}$/);
  assert.equal((await call('GET', '/devices', { token: parent.token })).body.length, 1);
  assert.equal((await call('PATCH', `/devices/${device.id}`, { token: parent.token, body: { name: 'Kofi A.' } })).body.name, 'Kofi A.');

  const rotated = await call('POST', `/devices/${device.id}/key`, { token: parent.token });
  assert.equal((await sendPosition(device, 1, 1)).status, 401); // old key stops working
  assert.equal((await sendPosition({ id: device.id, key: rotated.body.key }, 1, 1)).status, 201);

  assert.equal((await call('DELETE', `/devices/${device.id}`, { token: parent.token })).status, 204);
  assert.equal((await call('GET', '/devices', { token: parent.token })).body.length, 0);
});

test('account deletion removes everything', async () => {
  const parent = await newParent();
  const device = await newDevice(parent.token);
  await sendPosition(device, SCHOOL.lat, SCHOOL.lng);
  await call('POST', '/geofences', {
    token: parent.token,
    body: { deviceId: device.id, name: 'Home', ...SCHOOL, radiusM: 100 },
  });

  assert.equal((await call('DELETE', '/auth/me', { token: parent.token, body: { password: 'wrong-one' } })).status, 403);
  assert.equal((await call('DELETE', '/auth/me', { token: parent.token, body: { password: 'correct-horse' } })).status, 204);

  const left = await pool.query(
    `SELECT (SELECT count(*) FROM users WHERE id = $1) AS users,
            (SELECT count(*) FROM devices WHERE id = $2) AS devices,
            (SELECT count(*) FROM locations WHERE device_id = $2) AS locations,
            (SELECT count(*) FROM geofences WHERE device_id = $2) AS zones`,
    [parent.userId, device.id]
  );
  assert.deepEqual(left.rows[0], { users: '0', devices: '0', locations: '0', zones: '0' });
  assert.equal((await sendPosition(device, 1, 1)).status, 401);
  assert.equal((await call('POST', '/auth/login', { body: { email: parent.email, password: 'correct-horse' } })).status, 401);
});

test('cleanup deletes old positions but keeps the newest', async () => {
  const parent = await newParent();
  const device = await newDevice(parent.token);
  const old = (days) => new Date(Date.now() - days * 86400000).toISOString();
  await sendPosition(device, 1, 1, old(60));
  await sendPosition(device, 2, 2, old(45));
  await sendPosition(device, 3, 3, old(1));
  await deleteOldData();
  const { rows } = await pool.query('SELECT lat FROM locations WHERE device_id = $1 ORDER BY lat', [device.id]);
  assert.deepEqual(rows.map((r) => r.lat), [3]);

  const lonely = await newDevice(parent.token, 'Old only');
  await sendPosition(lonely, 4, 4, old(90));
  await deleteOldData();
  const kept = await pool.query('SELECT count(*) FROM locations WHERE device_id = $1', [lonely.id]);
  assert.equal(kept.rows[0].count, '1');
});

test('public pages and login limit', async () => {
  const privacy = await fetch(base + '/privacy');
  assert.equal(privacy.status, 200);
  assert.match(await privacy.text(), /deleted automatically after 30 days/);
  assert.equal((await fetch(base + '/delete-account')).status, 200);

  // Runs last: uses up the failed-login allowance for this test IP.
  let last;
  for (let i = 0; i < 9; i++) {
    last = await call('POST', '/auth/login', { body: { email: 'nobody@example.com', password: 'wrong-password' } });
  }
  assert.equal(last.status, 429);
});
