// Sends push notifications through Expo's push service, which forwards them
// to Firebase Cloud Messaging (Android) or Apple (iOS).
const { pool } = require('../db');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

// The function that actually sends. Tests replace it with a fake.
let transport = async (messages) => {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (process.env.EXPO_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
  const res = await fetch(EXPO_PUSH_URL, { method: 'POST', headers, body: JSON.stringify(messages) });
  if (!res.ok) throw new Error(`Expo push service answered ${res.status}`);
  const body = await res.json();
  return body.data; // one "ticket" per message, in the same order
};

function setPushTransport(fn) {
  transport = fn;
}

async function sendPushToUser(userId, { title, body, data }) {
  const { rows } = await pool.query('SELECT token FROM push_tokens WHERE user_id = $1', [userId]);
  if (rows.length === 0) return [];

  const messages = rows.map((r) => ({
    to: r.token,
    title,
    body,
    data,
    sound: 'default',
    priority: 'high',
    channelId: 'alerts', // the Android notification channel created by the app
  }));

  if (process.env.PUSH_DISABLED === '1') {
    console.log('[push disabled]', title, '-', body, `(${messages.length} phone(s))`);
    return [];
  }

  const tickets = (await transport(messages)) || [];
  // Forget phones that uninstalled the app or logged out.
  const dead = tickets
    .map((t, i) => (t?.status === 'error' && t.details?.error === 'DeviceNotRegistered' ? messages[i].to : null))
    .filter(Boolean);
  if (dead.length) await pool.query('DELETE FROM push_tokens WHERE token = ANY($1)', [dead]);
  return tickets;
}

module.exports = { sendPushToUser, setPushTransport };
