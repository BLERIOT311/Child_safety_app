# SafeTag – Child safety app

A parent opens the app, sees where the child is, and gets warned if the child
leaves a safe area.

| Folder | What's inside |
|---|---|
| `apps/mobile/` | React Native + Expo app (Android first) |
| `apps/server/` | Express + PostgreSQL backend |
| `firmware/` | ESP32 + SIM868 code (PlatformIO) |
| `docs/` | Requirements, API contract, diagrams |

- Plan and MVP scope: [`docs/requirements.md`](docs/requirements.md)
- API: [`docs/api.md`](docs/api.md)
- Roadmap (languages, tools, IDEs, deployment): [`docs/diagrams/roadmap.png`](docs/diagrams/roadmap.png)
- Run the server: [`apps/server/README.md`](apps/server/README.md)
- Test without hardware: `npm run fake-device` in `apps/server`
- Hardware plan (on hold): [`docs/hardware.md`](docs/hardware.md)

## Status
- [x] Phase 1 – Server: receive a position, give the latest position
- [x] Phase 2 – App: map with a marker (run it: [`apps/mobile/README.md`](apps/mobile/README.md))
- [ ] Phase 3 – Real device (on hold until the parts are bought: [`docs/hardware.md`](docs/hardware.md))
- [x] Phase 4 – Login, safe zones, push alerts
- [ ] Phase 5 – Release: code ready (Render config, CI, EAS builds, privacy pages, account deletion); your steps are in [`docs/release.md`](docs/release.md)
