// Settings read from .env. Variables starting with EXPO_PUBLIC_ are built
// into the app, so never put passwords or secret keys in them.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000').replace(/\/+$/, '');
export const DEVICE_ID = process.env.EXPO_PUBLIC_DEVICE_ID || 'safetag-001';

// How often the app asks the server for the newest position (polling).
export const POLL_INTERVAL_MS = 5000;

// A position older than this is shown as "not updating".
export const STALE_AFTER_MS = 2 * 60 * 1000;
