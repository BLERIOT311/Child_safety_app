// Code that talks to the SafeTag server. Screens call these functions
// instead of using fetch directly, so the server address and login token
// live in one place.
import { API_URL } from './config';

const TIMEOUT_MS = 8000;

let authToken = null;
let onUnauthorized = null;

export function setAuthToken(token) {
  authToken = token;
}

// Called when the server says the login expired (401), to log out.
export function setOnUnauthorized(fn) {
  onUnauthorized = fn;
}

async function request(method, path, body) {
  // Give up if the server doesn't answer in time, so polling doesn't pile up.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const sentToken = authToken;
  if (sentToken) headers.Authorization = `Bearer ${sentToken}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    const reason = err.name === 'AbortError' ? 'took too long to answer' : 'could not be reached';
    throw new Error(`Server ${reason} (${API_URL})`);
  } finally {
    clearTimeout(timer);
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && sentToken && onUnauthorized) onUnauthorized();
  if (!res.ok) {
    const error = new Error(data?.error || `Server error (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return data;
}

// Accounts
export const login = (email, password) => request('POST', '/auth/login', { email, password });
export const register = (email, password) => request('POST', '/auth/register', { email, password });
export const getMe = () => request('GET', '/auth/me');
export const deleteAccount = (password) => request('DELETE', '/auth/me', { password });

// Devices
export const getDevices = () => request('GET', '/devices');
export const createDevice = (name) => request('POST', '/devices', { name });
export const renameDevice = (id, name) => request('PATCH', `/devices/${id}`, { name });
export const newDeviceKey = (id) => request('POST', `/devices/${id}/key`);

// Positions. Returns null if the device hasn't sent one yet.
export async function getLatestLocation(deviceId) {
  try {
    return await request('GET', `/locations/latest?deviceId=${encodeURIComponent(deviceId)}`);
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

// Safe zones
export const getGeofences = (deviceId) => request('GET', `/geofences?deviceId=${encodeURIComponent(deviceId)}`);
export const createGeofence = (zone) => request('POST', '/geofences', zone);
export const updateGeofence = (id, changes) => request('PATCH', `/geofences/${id}`, changes);
export const deleteGeofence = (id) => request('DELETE', `/geofences/${id}`);

// Alerts and push
export const getAlerts = (limit = 30) => request('GET', `/alerts?limit=${limit}`);
export const registerPushToken = (token) => request('POST', '/push-tokens', { token });
export const unregisterPushToken = (token) => request('DELETE', '/push-tokens', { token });
