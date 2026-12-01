// Code that talks to the SafeTag server. Screens call these functions
// instead of using fetch directly, so the server address lives in one place.
import { API_URL } from './config';

const TIMEOUT_MS = 8000;

async function request(path) {
  // Give up if the server doesn't answer in time, so polling doesn't pile up.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL}${path}`, { signal: controller.signal });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
  } catch (err) {
    const reason = err.name === 'AbortError' ? 'timed out' : 'could not connect';
    throw new Error(`Server ${reason} (${API_URL})`);
  } finally {
    clearTimeout(timer);
  }
}

// Returns the latest location, or null if the device hasn't sent one yet.
export async function getLatestLocation(deviceId) {
  const { status, body } = await request(`/locations/latest?deviceId=${encodeURIComponent(deviceId)}`);
  if (status === 404) return null;
  if (status !== 200) throw new Error(body.error || `Server error (${status})`);
  return body;
}
