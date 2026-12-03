# Testing and release

## Principle

Each rule is proven at the **cheapest level that can prove it**: unit, component, native integration or E2E. **Camera, push, links, biometrics, protected storage and performance are proven on real devices in release builds.** A native change ships through the stores; **an OTA update carries only JavaScript and assets compatible with the installed runtime.**

## Why

A scanner that works in debug can fail in a minified release build, and an OTA bundle that expects a native module the installed binary lacks crashes at launch. Tests at the wrong level are slow or blind.

## Test levels

| Level | Tools | Proves |
|---|---|---|
| Unit | Jest | pure functions, schemas, mappers, link parsing, expiry logic, single-flight refresh |
| Component | Jest + React Native Testing Library | loading, empty, error, offline, permission states, accessibility props |
| View model | Jest (hook rendered without the screen) | interaction state, online and offline branches, repeated reads ignored |
| Native integration | development and release builds on devices | secure storage, SQLite and migrations, camera, push, links, biometrics, OTA and rollback, backup exclusion |
| E2E | Maestro | the critical journeys end to end |

- **Real devices are mandatory** for camera, push, biometrics, links, protected storage and performance, including at least one modest Android.
- **Release builds with minification** are part of the matrix; a defect that appears only there is real.
- Detox replaces Maestro only if gray-box synchronisation becomes necessary.

## Releases and updates

- **Store build:** native code, permissions, entitlements, native SDKs, platform configuration (MM-09.5).
- **OTA allowed:** JavaScript and assets compatible with the installed `runtimeVersion` (MM-09.4).
- Updates are **signed**, **promoted by channel**, **released gradually** and have a **tested rollback** (MM-09.6).
- Local database migrations are **additive**, so a rollback still opens the database (MM-09.7).
- Review the store policies on data use, permissions and update behaviour before each release.

## Example

```yaml
# .maestro/scan-denied-permission.yaml
appId: com.example.courses
---
- launchApp
- tapOn: "Ler código do curso"
- assertVisible: "Permitir câmera"
- tapOn: "Agora não"
- assertVisible: "Buscar curso"
```

## Checklist

- MM-10.1 each rule has a test at the cheapest level that proves it;
- MM-10.2 camera, push, links, biometrics and protected storage are proven on real devices in release builds;
- MM-10.3 critical journeys have an E2E flow;
- MM-09.4 OTA carries only compatible JavaScript and assets;
- MM-09.5 native changes ship as store builds;
- MM-09.6 updates are signed, staged and have a tested rollback;
- MM-09.7 local database migrations are additive.

## Sources

- [React Native testing overview](https://reactnative.dev/docs/testing-overview)
- [Expo unit testing](https://docs.expo.dev/develop/unit-testing/)
- [Maestro](https://maestro.mobile.dev/getting-started/writing-your-first-flow)
- [Expo runtime versions](https://docs.expo.dev/eas-update/runtime-versions/)
- [EAS Update](https://docs.expo.dev/eas-update/introduction/)
