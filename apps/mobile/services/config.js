// Settings read from .env. Variables starting with EXPO_PUBLIC_ are built
// into the app, so never put passwords or secret keys in them.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000').replace(/\/+$/, '');

// How often the app asks the server for the newest position (polling).
export const POLL_INTERVAL_MS = 5000;

// How often the app checks for new alerts while it is open.
export const ALERT_POLL_INTERVAL_MS = 10000;

// A position older than this is shown as "not updating".
export const STALE_AFTER_MS = 2 * 60 * 1000;

// Safe zone size limits (the server checks the same limits).
export const MIN_RADIUS_M = 50;
export const MAX_RADIUS_M = 1000;
