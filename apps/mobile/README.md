# SafeTag mobile app (Phase 2)

React Native + Expo (SDK 58) with Expo Router. One screen: a Google Map with
the child's latest position, refreshed every 5 seconds from the server.

```
app/_layout.js              wraps every screen (header, status bar)
app/index.js                the map screen
components/ChildMarker.js   the blue dot on the map
components/StatusCard.js    "Location live · Last seen 10:42" card
services/api.js             calls the server
services/useLatestLocation.js  polls the server every 5 s
services/config.js          server address and settings from .env
```

## Run it on your Android phone

You need 3 terminals open.

**1. Start the server** (see `apps/server/README.md` for first-time setup):
```bash
cd apps/server
```
```bash
npm run dev
```

**2. Send fake positions** (no hardware needed). Change `--lat`/`--lng` to a place near you:
```bash
cd apps/server
```
```bash
npm run fake-device -- --lat 48.8566 --lng 2.3522
```

**3. Start the app:**
```bash
cd apps/mobile
```
```bash
cp .env.example .env
```
Edit `.env` and set `EXPO_PUBLIC_API_URL` to your laptop's Wi-Fi IP, for
example `http://192.168.1.20:3000` (on the Android emulator use
`http://10.0.2.2:3000`). Then:
```bash
npm install
```
```bash
npx expo start
```
Install **Expo Go** from the Play Store, scan the QR code, and the map opens.
The blue dot should move in a small circle every 5 seconds.

## If it doesn't work
- **"Server could not connect"**: phone and laptop must be on the same Wi-Fi,
  the IP in `.env` must be your laptop's, and your firewall must allow port 3000.
  Test by opening `http://YOUR-IP:3000/health` in the phone's browser.
- **Changed `.env` but nothing happened**: stop Expo and run `npx expo start --clear`.
- **Blank grey map in your own build** (not Expo Go): set `GOOGLE_MAPS_API_KEY`
  in `.env`. Expo Go doesn't need it.
