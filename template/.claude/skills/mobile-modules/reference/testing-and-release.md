# Testing and release

## Principle

Each rule is proven at the **cheapest level that can prove it**: unit, component, native integration or E2E. **Camera, push, links, biometrics, protected storage, network and performance are proven on real devices in release builds.** A native change ships through the stores; **OTA updates carry only JavaScript and assets compatible with the installed runtime.**

## Why

A scanner that works in debug can fail in a minified release build, and an OTA bundle that expects a native module the installed binary lacks crashes at launch. Tests at the wrong level are slow or blind.

## Test levels

| Level | Tools | Proves |
|---|---|---|
| Unit | Jest | pure functions, schemas, mappers, `validUntil` logic, link and QR parsing, single-flight refresh |
| Component | Jest + React Native Testing Library | loading, empty, error, offline, permission states, accessibility props |
| Native integration | development and release builds on devices | SecureStore, SQLite with WAL and migration, biometrics, camera, push, links, OTA and rollback, backup exclusion |
| E2E | **Maestro** (black-box flows) | the critical journeys end to end |

- Detox replaces Maestro if gray-box synchronisation and React Native debugging become necessary. Appium only with existing WebDriver or device-farm infrastructure.
- **Real devices are mandatory** for camera, push, biometrics, links, protected storage, network and performance. Include at least one modest Android device.
- **Release builds with minification enabled** are part of the matrix. A defect that appears only with minification is real.
- Tests of the offline package use the twelve cases in [`offline-and-storage.md`](offline-and-storage.md): switch off by default; space estimate; essential package after opt-in; documents by selection; indicator; manual removal; logout and account switch wipe; `validUntil` blocks without network; sync removes revoked items; forbidden content cannot be stored; no automatic public export; check-in without network fails closed with no outbox.
- Tests of the contract: a generated-types check, an `oasdiff` gate that accepts a compatible addition and blocks a removal, and a compatibility matrix with current, N-1 and N-2 and a sunset of at least 180 days.

## Releases and updates

- **Store build needed:** native code, permissions, entitlements, native SDKs, platform configuration.
- **OTA allowed:** JavaScript and assets compatible with the installed `runtimeVersion` (MM-09.4, MM-09.5).
- `runtimeVersion` prevents an incompatible bundle from reaching an older binary.
- Updates are **signed**, **promoted by channel**, **released gradually** and have a **rollback tested** (MM-09.6).
- Local database migrations are **additive** and keep an OTA rollback safe (MM-09.7).
- A forced update before the compatibility window needs a recorded risk and decision (MM-09.8).
- EAS Build and Update are an operational option, not an architectural requirement; keep the exit to local builds and other services.
- Review the store policies on data use, permissions and update behaviour before each release.

## Evidence for a journey

For each mobile journey, the walkthrough script or test report records, **without a QR code, private screenshot or personal data**:

- the IDs of unit and component tests and their result;
- build, runtime and app version, and platform;
- the E2E flow and result;
- the real devices used;
- external evidence for camera, push, links, offline and VoiceOver or TalkBack where they apply;
- the checklist items (`MM-*`) verified;
- blockers and who owns them.

A journey **stays blocked** while required evidence is missing. Steps that need hardware, the system settings or a screen reader remain manual or external.

## Telemetry

Observe build, runtime and OTA version, OS and device model, error codes, sync duration, database and migration state, crash, ANR and OOM, online state and the technical step. Never record tokens, QR, personal or chat data, request or response bodies, URLs with parameters, push tokens or private screenshots (see [`security.md`](security.md)).

## Example

```yaml
# .maestro/check-in-denied-permission.yaml
appId: com.example.academy
---
- launchApp
- tapOn: "Fazer check-in"
- assertVisible: "Permitir câmera"
- tapOn: "Agora não"
- assertVisible: "Digitar código"
```

## Checklist

- MM-10.1 each rule has a test at the right level;
- MM-10.2 scanner, push, links, biometrics and protected storage are proven on real devices in release builds;
- MM-10.3 critical journeys have an E2E flow;
- MM-10.5 web and mobile targets do not call each other and CI uses `affected`;
- MM-10.6 journey evidence exists and carries no personal data;
- MM-09.4 OTA only carries compatible JavaScript and assets;
- MM-09.5 native changes ship as store builds;
- MM-09.6 updates are signed, staged and have a tested rollback;
- MM-09.7 database migrations are additive;
- MM-09.8 a forced update has a recorded reason.

## Cross-links

- Web tests: `../../frontend-modules/reference/components.md`.
- Journey walkthroughs: `../../flow-walkthrough/`.
- Device capabilities: [`device-capabilities.md`](device-capabilities.md).

## Sources

- [React Native testing overview](https://reactnative.dev/docs/testing-overview)
- [Expo unit testing](https://docs.expo.dev/develop/unit-testing/)
- [Maestro](https://maestro.mobile.dev/getting-started/writing-your-first-flow)
- [Detox](https://wix.github.io/Detox/docs/introduction/getting-started)
- [Appium drivers](https://appium.io/docs/en/latest/ecosystem/drivers/)
- [EAS Update](https://docs.expo.dev/eas-update/)
- [Expo runtime versions](https://docs.expo.dev/eas-update/runtime-versions/)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play device and network abuse](https://support.google.com/googleplay/android-developer/answer/13315670)
