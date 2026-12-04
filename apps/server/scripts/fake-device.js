// Pretends to be a SafeTag device: sends a position every few seconds,
// walking in a slow circle, so you can test the app without hardware.
//
// Usage (server must be running):
//   npm run fake-device -- --device st-xxxx --key YOUR_DEVICE_KEY
//   npm run fake-device -- --device st-xxxx --key YOUR_DEVICE_KEY --lat 5.3600 --lng -4.0083
//
// Get the device ID and key in the app: "Add your child's SafeTag".
// Other options: --every 5 (seconds), --radius 150 (metres of the walking circle),
// --server http://localhost:3000
const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
}

const SERVER = arg('server', 'http://localhost:3000');
const DEVICE_ID = arg('device');
const KEY = arg('key');
if (!DEVICE_ID || !KEY) {
  console.error('Usage: npm run fake-device -- --device st-xxxx --key YOUR_DEVICE_KEY');
  console.error('Get both in the app when you add your child\'s SafeTag.');
  process.exit(1);
}
const CENTER_LAT = Number(arg('lat', 48.8566)); // change to a place near you
const CENTER_LNG = Number(arg('lng', 2.3522));
const EVERY_S = Number(arg('every', 5));
const RADIUS_M = Number(arg('radius', 150));

let step = 0;
async function sendOne() {
  const angle = (step++ * 2 * Math.PI) / 40; // one lap every 40 positions
  const dLat = (RADIUS_M * Math.cos(angle)) / 111320;
  const dLng = (RADIUS_M * Math.sin(angle)) / (111320 * Math.cos((CENTER_LAT * Math.PI) / 180));
  const body = { deviceId: DEVICE_ID, lat: CENTER_LAT + dLat, lng: CENTER_LNG + dLng };
  try {
    const res = await fetch(`${SERVER}/locations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Device-Key': KEY },
      body: JSON.stringify(body),
    });
    if (res.status === 401) console.error('401: wrong --device or --key');
    else console.log(res.status, body.lat.toFixed(6), body.lng.toFixed(6));
  } catch (err) {
    console.error(`Could not reach ${SERVER}: ${err.message}`);
  }
}

console.log(`Sending positions for ${DEVICE_ID} to ${SERVER} every ${EVERY_S}s. Ctrl+C to stop.`);
sendOne();
setInterval(sendOne, EVERY_S * 1000);
