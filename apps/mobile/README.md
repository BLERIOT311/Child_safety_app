# SafeTag mobile app

React Native + Expo (SDK 58) with Expo Router, Android first.

**Screens**
- **Log in / Create account**
- **Map**: the child's position (updates every 5 s), safe zones as circles, "Inside School" status
- **Add SafeTag**: name the child's device, get its ID and secret key
- **Safe zones**: list with an on/off switch each
- **New / edit safe zone**: tap the map to place it, drag the pin, slider for size (50 m – 1 km), name, delete
- **Alerts**: "Ama left School", "Back in School", newest first
- **Settings**: account, device ID, new device key, log out

```
app/_layout.js         logged out → login/register; logged in → (app)
app/login.js, register.js
app/(app)/_layout.js   notifications setup; screens for logged-in parents
app/(app)/index.js     map
app/(app)/zones/       zone list and editor
app/(app)/alerts.js, add-device.js, settings.js
components/            map marker, zone circle, status card, buttons, fields
services/api.js        every call to the server
services/auth.js       login state (token saved in secure storage)
services/notifications.js  push setup and local notifications
```

## Run it on your Android phone (Expo Go)

**1. Start the server** (first time: see `apps/server/README.md`):
```bash
cd apps/server
```
```bash
npm run migrate
```
```bash
npm run dev
```

**2. Start the app:**
```bash
cd apps/mobile
```
```bash
cp .env.example .env
```
In `.env`, set `EXPO_PUBLIC_API_URL` to your laptop's Wi-Fi IP, for example
`http://192.168.1.20:3000` (Android emulator: `http://10.0.2.2:3000`). Then:
```bash
npm install
```
```bash
npx expo start
```
Scan the QR code with **Expo Go**.

**3. In the app:** create an account, then tap **Add SafeTag** and type your
child's name. Write down the **device ID** and **key** it shows.

**4. Start the fake device** with that ID and key (use a place near you):
```bash
cd apps/server
```
```bash
npm run fake-device -- --device st-xxxxxxxx --key YOUR_KEY --lat 5.36 --lng -4.0083
```
The dot walks a 150 m circle.

**5. Test an alert:** open **Safe zones → Add safe zone**, tap the map on one
side of the circle the dot is walking, set the size to about 100 m, name it
"School" and save. Each lap, the dot leaves and comes back, and you get
"Ama left School at …" and "Back in School".

## Notifications: Expo Go vs a development build
- **Expo Go (Android)** can't receive real push notifications (Expo removed
  this in SDK 53). While the app is open or recently in the background, it
  checks for new alerts every 10 s and shows them as notifications itself.
  Good enough for testing.
- **Real push** (alerts arrive even when the app is closed) needs a
  **development build** and a free Expo account. One-time setup:
  1. ```bash
     npx eas-cli@latest login
     ```
  2. ```bash
     npx eas-cli@latest init
     ```
     Put the project ID it prints into `.env` as `EAS_PROJECT_ID`.
  3. Set up Firebase Cloud Messaging for Android push: follow Expo's guide
     "Obtain Google Service Account Keys using FCM V1" and upload the key with
     `npx eas-cli@latest credentials`.
  4. ```bash
     npx eas-cli@latest build --profile development --platform android
     ```
     Install the APK it gives you on your phone and run `npx expo start --dev-client`.

## Checks
```bash
npm run lint
```

## If it doesn't work
- **"Server could not be reached"**: phone and laptop on the same Wi-Fi, the IP
  in `.env` is your laptop's, and your firewall allows port 3000. Test by
  opening `http://YOUR-IP:3000/health` in the phone's browser.
- **Changed `.env` but nothing happened**: stop Expo and run `npx expo start --clear`.
- **Blank grey map in your own build** (not Expo Go): set `GOOGLE_MAPS_API_KEY` in `.env`.
- **Fake device says 401**: the `--device` or `--key` is wrong; make a new key in Settings.
