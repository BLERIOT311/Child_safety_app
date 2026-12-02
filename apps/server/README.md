# SafeTag server

Express + PostgreSQL. Parent accounts, devices, positions, safe zones, alerts
and push notifications. See [`docs/api.md`](../../docs/api.md) for every route.

```
src/index.js               starts the server
src/app.js                 all routes in one Express app
src/routes/                auth, devices, locations, geofences, alerts, pushTokens
src/middleware/auth.js     checks parent logins (JWT) and device keys
src/services/geo.js        distance and edge-margin maths
src/services/geofenceCheck.js  inside/outside check on every new position
src/services/push.js       sends notifications through Expo
migrations/                SQL files that create the tables
scripts/fake-device.js     pretends to be a SafeTag (no hardware needed)
test/api.test.js           automatic tests
```

## Run it locally
1. Create the database (once):
   ```bash
   createdb safetag
   ```
2. Set up your config:
   ```bash
   cp .env.example .env
   ```
   In `.env`, set `DATABASE_URL` to your PostgreSQL user and password, and
   replace `JWT_SECRET` with your own random value:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
3. Install and create the tables (run `migrate` again after every update):
   ```bash
   npm install
   ```
   ```bash
   npm run migrate
   ```
4. Start the server:
   ```bash
   npm run dev
   ```

## Run the tests
Uses the database in `.env` (it adds test accounts with random emails):
```bash
npm test
```

## Try it without the app
```bash
curl -X POST http://localhost:3000/auth/register -H "Content-Type: application/json" -d '{"email":"me@example.com","password":"a-good-password"}'
```
Copy the `token` from the answer, then add a device:
```bash
curl -X POST http://localhost:3000/devices -H "Content-Type: application/json" -H "Authorization: Bearer PASTE_TOKEN" -d '{"name":"Ama"}'
```
Copy the `id` and `key`, then start the fake device:
```bash
npm run fake-device -- --device PASTE_ID --key PASTE_KEY --lat 5.36 --lng -4.0083
```
The fake device walks a 150 m circle. To see alerts, create a safe zone of
about 100 m centred on one side of that circle: the child will leave and come
back every lap.
