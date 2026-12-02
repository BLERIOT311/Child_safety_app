# SafeTag – API contract

Base URL (local): `http://localhost:3000`. All bodies are JSON.

**Who can call what**
- **Parent routes** need `Authorization: Bearer <token>` (from register/login).
- **Device route** (`POST /locations`) needs `X-Device-Key: <key>` (shown once when the device is added).
- Errors always look like `{ "error": "message" }`.

## Health
`GET /health` → `200 { "ok": true }`

## Accounts
| Method & path | Body | Success |
|---|---|---|
| `POST /auth/register` | `{ email, password }` (password 8–72 chars) | `201 { token, user: { id, email } }` · `409` email taken |
| `POST /auth/login` | `{ email, password }` | `200 { token, user }` · `401` wrong email or password |
| `GET /auth/me` | – | `200 { id, email }` |
| `DELETE /auth/me` | `{ password }` | `204`; deletes the account and all its data · `403` wrong password |

Tokens last 30 days. After 10 failed logins/sign-ups from one IP in 15 minutes, further attempts get `429` until the window ends.

## Devices (parent)
| Method & path | Body | Success |
|---|---|---|
| `GET /devices` | – | `200 [{ id, name, createdAt }]` |
| `POST /devices` | `{ name }` | `201 { id, name, createdAt, key }`; **the key is shown only here** |
| `PATCH /devices/:id` | `{ name }` | `200 { id, name, createdAt }` |
| `POST /devices/:id/key` | – | `200 { id, key }`; the old key stops working |
| `DELETE /devices/:id` | – | `204`; also deletes its zones, alerts and positions |

## Positions
`POST /locations` (device, header `X-Device-Key`)
```json
{ "deviceId": "st-3f9a1c2b", "lat": 5.36, "lng": -4.0083, "recordedAt": "2026-12-02T10:42:00Z" }
```
`recordedAt` is optional (defaults to when the server receives it).
→ `201` the stored position · `400` invalid values · `401` unknown device or wrong key.
Each position is checked against the device's active safe zones (see below).

`GET /locations/latest?deviceId=st-…` (parent)
→ `200 { id, deviceId, lat, lng, recordedAt, receivedAt }` · `404` no position yet, or not your device.

## Safe zones (parent)
A zone is a circle: centre (`lat`, `lng`) and `radiusM` from 50 to 1000 metres.

| Method & path | Body | Success |
|---|---|---|
| `GET /geofences?deviceId=st-…` | – | `200 [zone]` |
| `POST /geofences` | `{ deviceId, name, lat, lng, radiusM, enabled? }` | `201 zone` |
| `PATCH /geofences/:id` | any of `{ name, lat, lng, radiusM, enabled }` | `200 zone` |
| `DELETE /geofences/:id` | – | `204` |

```json
{ "id": 4, "deviceId": "st-3f9a1c2b", "name": "School", "lat": 5.36, "lng": -4.0083,
  "radiusM": 200, "enabled": true, "inside": true, "createdAt": "…", "updatedAt": "…" }
```
`inside` is `true`, `false`, or `null` (not known yet: after creating, moving,
resizing or re-enabling a zone, the next position sets it without an alert).

### How alerts are decided
- Inside → outside sends **"Ama left School at 10:42"**; outside → inside sends **"Back in School"**.
- An edge margin of 10% of the radius (max 20 m) stops GPS wobble at the edge from causing repeated alerts.
- Only the newest position counts; positions that arrive late are stored but don't trigger alerts.
- Paused zones (`enabled: false`) never alert.
- Times use the server's `ALERT_TIMEZONE`.

## Alerts (parent)
`GET /alerts?limit=30` (max 100), newest first:
```json
[{ "id": 12, "deviceId": "st-3f9a1c2b", "deviceName": "Ama", "geofenceId": 4,
   "geofenceName": "School", "kind": "exit", "lat": 5.362, "lng": -4.008, "createdAt": "…" }]
```

## Push notifications (parent)
| Method & path | Body | Success |
|---|---|---|
| `POST /push-tokens` | `{ token }` (an Expo push token) | `204` |
| `DELETE /push-tokens` | `{ token }` | `204` |

The server sends alerts through Expo's push service to every phone registered
by the parent. Set `PUSH_DISABLED=1` to print them in the terminal instead.

## Public web pages
- `GET /privacy`: privacy policy (link it in the Play Console)
- `GET /delete-account`: how to delete an account (link it in the Play Console)

## Data retention
Positions and alerts older than `LOCATION_RETENTION_DAYS` (default 30) are
deleted automatically every 6 hours; each device's newest position is kept.
