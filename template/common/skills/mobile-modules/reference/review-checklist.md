# Review checklist

## Verification levels

Use **S** static inspection, **U** unit/component, **I** integration, **E** device end-to-end, and **O** release/operational evidence. Apply them as follows: MM-01/02 `S`; MM-03 `S,I`; MM-04 `U,I,E`; MM-05 `U,I`; MM-06 `U,E,O`; MM-07 `S,I,E`; MM-08 `I,E,O`; MM-09 `I,E,O`; MM-10 `S,U,I,E`. A finding uses `location | rule ID | evidence | impact | minimum fix | validation`.

## Principle

A review walks this checklist **item by item** and cites the ID and the piece that owns it. Each item is one observable statement. IDs are stable: never renumbered, never reused. Security items are never downgraded to a preference.

## How to cite

```text
<file>:<line> violates MM-02.3 (boundaries.md): ui imports data-access and fetches server data.
```

## MM-01 Anatomy — `module-anatomy.md`

- [ ] **MM-01.1** A route file only reads params and renders a feature. Violation: a route file that calls the API or holds a rule.
- [ ] **MM-01.2** Every file lives in `<scope>/<type>` or `shared/<type>`. Violation: `src/components/LessonRow.tsx`.
- [ ] **MM-01.3** One scope per API resource, and `shared` imports no scope.
- [ ] **MM-01.4** Native folders are generated; config and plugins are edited instead. Violation: an undocumented hand edit in `ios/`.
- [ ] **MM-01.5** Identifiers and folders in English `kebab-case`; user text in the product language. Violation: `feature-aulas/`.
- [ ] **MM-01.6** Each `platform` folder is one capability, with an interface in device terms. Violation: `platform/enrollment-sync/`.

## MM-02 Boundaries — `boundaries.md`

- [ ] **MM-02.1** A `feature` does not import another `feature`.
- [ ] **MM-02.2** A `data-access` imports only its own scope, `shared`, `util` and `platform`.
- [ ] **MM-02.3** A `ui` does not import `data-access`, `feature` or `platform`.
- [ ] **MM-02.4** A `util` imports only `util`.
- [ ] **MM-02.5** `shared` imports no scope.
- [ ] **MM-02.6** A `platform` driver imports no domain code and no HTTP client. Violation: `code-scanner.ts` importing a `Course` type.
- [ ] **MM-02.7** The mobile app imports no code of another app in the repository.
- [ ] **MM-02.8** Code shared with another app touches no React Native, DOM, network, storage or environment.
- [ ] **MM-02.9** No import cycles and no `index.ts` barrel per folder.

## MM-03 API and contract — `contract.md`

- [ ] **MM-03.1** Permissions, stages and action states are read from the API. Violation: `lesson.position <= lastCompleted + 1` deciding `canComplete`.
- [ ] **MM-03.2** Types are generated from OpenAPI; no hand-written response type.
- [ ] **MM-03.3** Only the data layer imports the generated types and the HTTP client.
- [ ] **MM-03.4** Unknown fields and enum values are tolerated, with a fallback branch.
- [ ] **MM-03.5** An unsupported-version answer leads to the update screen, never a generic error.

## MM-04 Navigation and links — `navigation-and-deep-links.md`

- [ ] **MM-04.1** Resource identity lives in the path; route files are shells.
- [ ] **MM-04.2** External parameters are validated by a schema, with a safe failure. Violation: `Number(params.id)` used directly.
- [ ] **MM-04.3** Transient state is not in the route. Violation: `?modalOpen=true`.
- [ ] **MM-04.4** Links that open the app are verified Universal Links and App Links.
- [ ] **MM-04.5** A route opened from a push or link re-authorises through the API.
- [ ] **MM-04.6** Hosts and paths the app opens come from one allowlist. Violation: `router.push(url)` of an arbitrary string.

## MM-05 Data and state — `data-and-state.md`

- [ ] **MM-05.1** One owner per cache key, with a factory in its `data-access`. Violation: `['lessons', id]` inline in a feature.
- [ ] **MM-05.2** Server data is not stored in `useState` or a global store.
- [ ] **MM-05.3** Mutations live in `data-access` and invalidate the owner's keys.
- [ ] **MM-05.4** A journey with behaviour has a screen hook testable without rendering.
- [ ] **MM-05.5** Forms use react-hook-form + Zod; the payload comes from a tested pure function.
- [ ] **MM-05.6** Tokens never enter the query cache or a persister, and refresh is single-flight.

## MM-06 Errors, UI, accessibility, performance — `errors-and-feedback.md`, `components-accessibility-and-performance.md`

- [ ] **MM-06.1** Every read draws loading, empty, error with retry and offline.
- [ ] **MM-06.2** Every mutation blocks double submission.
- [ ] **MM-06.3** API messages are filtered once, with a product-language fallback. Violation: a status-code `switch` in a screen.
- [ ] **MM-06.4** Every control exposes name, role, state and action.
- [ ] **MM-06.5** Touch targets are at least 44 pt (iOS) and 48 dp (Android).
- [ ] **MM-06.6** Font scaling is not disabled and layouts survive large sizes.
- [ ] **MM-06.7** Camera journeys have a non-camera alternative and never read the raw payload aloud.
- [ ] **MM-06.8** Performance claims come from a release-build baseline on representative devices.
- [ ] **MM-06.9** Each critical journey has a cognitive walkthrough and realistic task test, with completion, time, error, recovery and abandonment measured separately.

## MM-07 Security and device — `security.md`, `device-capabilities.md`

- [ ] **MM-07.1** A permission is asked in the context of the action, never on launch.
- [ ] **MM-07.2** Native APIs are called only through `shared/platform` drivers.
- [ ] **MM-07.3** Every permission state, including the return from Settings, is a journey state.
- [ ] **MM-07.4** No token in persistent JavaScript storage: refresh token in Keychain/Keystore, access token in memory. Violation: a token in AsyncStorage.
- [ ] **MM-07.5** Nothing sensitive in logs, analytics or crash reports. Violation: `console.log(response)`.
- [ ] **MM-07.6** External sign-in uses Authorization Code + PKCE in the system browser. Violation: a WebView login.
- [ ] **MM-07.7** Scanned values and links are validated as hostile; the API authorises.
- [ ] **MM-07.8** No certificate pinning without a documented threat and a tested rotation.
- [ ] **MM-07.9** Biometrics only unlock a local key.
- [ ] **MM-07.10** App switcher and screenshots of protected screens are evaluated.
- [ ] **MM-07.11** Release builds have debugging off and no secret in the bundle or config.

## MM-08 Offline — `offline-and-storage.md`

- [ ] **MM-08.1** Offline data is decided in the spec and minimal, without other people's personal data.
- [ ] **MM-08.2** The durable store is owned by the resource's `data-access`, not the Query persister.
- [ ] **MM-08.3** Private area, per-account namespace, outside backup.
- [ ] **MM-08.4** Expiry issued by the API blocks content without network. Violation: the device computes its own expiry.
- [ ] **MM-08.5** Logout and account switch erase everything of the account.
- [ ] **MM-08.6** Sync removes revoked items in one transaction.
- [ ] **MM-08.7** Offline writes exist only with their own design; otherwise they fail closed. Violation: a queue without idempotency key.
- [ ] **MM-08.8** The UI indicates what is offline, sizes large downloads, shows progress/cancel/retry and last sync, and allows manual removal.
- [ ] **MM-08.9** No automatic export to a public area.

## MM-09 Push, updates and stores — `device-capabilities.md`, `testing-and-release.md`

- [ ] **MM-09.1** Push is opt-in and the app works without it.
- [ ] **MM-09.2** The push payload is generic text plus an opaque id.
- [ ] **MM-09.3** The device token is tied to installation and account and removed at logout.
- [ ] **MM-09.4** OTA carries only JavaScript and assets compatible with the installed runtime.
- [ ] **MM-09.5** Native code, permissions and entitlements ship as store builds.
- [ ] **MM-09.6** Updates are signed, staged and have a tested rollback.
- [ ] **MM-09.7** Local database migrations are additive and rollback-safe.

## MM-10 Tests and lint — `testing-and-release.md`, `boundaries.md`

- [ ] **MM-10.1** Each rule has a test at the cheapest level that proves it.
- [ ] **MM-10.2** Camera, push, links, biometrics and protected storage are proven on real devices in release builds.
- [ ] **MM-10.3** Critical journeys have an E2E flow.
- [ ] **MM-10.4** Boundary rules are in the lint at `error`, with cycles forbidden, each fired against a violating fixture.
