# SafeTag hardware (on hold)

> **Status: on hold until the parts budget is available.** The software is
> built and tested without hardware, using `npm run fake-device` in
> `apps/server`. When the device is ready it only has to do what the fake
> device already does: send its position to the server.

## What the device does
1. Gets a GPS fix from the SIM868 (latitude, longitude, time).
2. Connects to the internet over mobile data (GPRS) with the SIM card.
3. Sends the position to the server every 10–30 seconds:
   ```http
   POST /locations
   X-Device-Key: <the key shown in the app when the device was added>
   Content-Type: application/json

   {"deviceId":"st-…","lat":5.3600,"lng":-4.0083,"recordedAt":"2026-12-02T10:42:00Z"}
   ```
4. Sleeps between sends to save battery.

The full API is in [`api.md`](api.md).

## Parts list (approximate prices, 2026)
| Part | Why | About |
|---|---|---|
| ESP32 dev board (e.g. ESP32-DevKitC) | The microcontroller that runs the firmware | $5–8 |
| SIM868 module | GPS + GSM/GPRS in one chip | $15–25 |
| GPS antenna + GSM antenna | Usually sold with the module; check | $3–5 |
| 3.7 V LiPo battery, 1000–2000 mAh | Power | $5–10 |
| LiPo charger board (TP4056 with protection) | Charges the battery over USB | $1–2 |
| Step-up/step-down regulator able to supply 2 A peaks | The SIM868 draws up to 2 A when it transmits; a weak supply makes it reset | $2–4 |
| Micro SIM card with a data plan | Mobile internet for GPRS (2G must still be available in your country) | local price |
| Jumper wires, small case | Assembly | $3–5 |

**Total: roughly $35–60** plus the SIM plan.

Before buying, check that **2G/GPRS still works with your mobile operator**.
SIM868 is a 2G module; where 2G has been switched off, a 4G LTE Cat-M/NB-IoT
module (e.g. SIM7080G) is needed instead.

## Wiring overview (to confirm against your exact boards)
| SIM868 | ESP32 |
|---|---|
| TX | RX2 (GPIO16) |
| RX | TX2 (GPIO17) |
| PWRKEY | any free GPIO (e.g. GPIO4) |
| GND | GND (shared ground is required) |
| VBAT | regulator output (3.7–4.2 V, 2 A), **not** the ESP32 3.3 V pin |

## Firmware plan
See [`../firmware/README.md`](../firmware/README.md).
