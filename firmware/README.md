# SafeTag firmware (on hold)

ESP32 + SIM868 code, written in C++ with the Arduino framework and built with
**PlatformIO** (VS Code extension). Work starts once the parts are bought;
see [`docs/hardware.md`](../docs/hardware.md).

## Planned structure
```
firmware/
├── platformio.ini      board, libraries, serial speed
├── include/
│   └── config.h        server address, device ID and key (not committed)
└── src/
    └── main.cpp        setup() and loop()
```

## Planned libraries
- **TinyGSM**: talks to the SIM868 (network, GPRS, GPS)
- **ArduinoHttpClient**: sends the HTTP request
- **ArduinoJson**: builds the request body

## Loop, in plain words
1. Power on the SIM868 and wait for the network.
2. Turn on GPS and wait for a fix.
3. Send `POST /locations` with the `X-Device-Key` header.
4. If sending fails, keep the position and retry next time.
5. Sleep, then repeat.

## Testing without hardware
The server includes a fake device that behaves the same way:
```bash
cd apps/server
```
```bash
npm run fake-device -- --device st-xxxx --key YOUR_DEVICE_KEY
```
