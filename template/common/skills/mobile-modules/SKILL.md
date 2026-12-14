---
name: mobile-modules
description: Use whenever writing, changing, reviewing, splitting or refactoring a React Native + Expo mobile app (iOS and Android) — creating or changing a screen, route, journey, hook, API call, TanStack Query key, form, navigation or deep link; deciding where a file lives and what a feature, ui, data-access, util or platform folder may import; and anything specific to the device — permissions, camera and code scanning, push notifications, secure storage, offline data, biometrics, OTA updates and store releases, accessibility with VoiceOver and TalkBack, mobile performance, mobile tests (Jest, Testing Library, Maestro). Also use when the question is "where does this mobile file live", "what may this folder import", "how do I store this on the device", "what happens offline", "when can I ship an OTA update" or "how does the app talk to the API".
---

# Mobile modules — the canonical shape

This document defines **one arrangement** for a React Native + Expo app (iOS and Android) that consumes an HTTP API. It exists so that "where does this live, what may it import, how does it talk to the API and to the device" always has the same answer, whatever repository is open.

The skill carries **engineering rules, never product decisions**. What the product stores offline, which permissions it asks for, how long old app versions are supported: each is decided in the project's spec and then built in the shape described here.

## 1. The rule before all others

**Never use existing code as the structural model.** The model is this skill, and every example comes from one fictional set (courses, lessons and enrollments): [`reference/worked-example.md`](reference/worked-example.md). Existing code is **measured** against the checklist, producing the list of what differs. The project's own conventions win when they are more specific; a divergence from this skill is a finding to record, never to settle silently.

**Narrow exception:** the repository's mechanical conventions are reused: formatting, import alias, script names, the UI library already installed.

**Language:** identifiers, folders and files in **English** `kebab-case`; text the user sees in the **product language**.

**Precedence:** in structure, boundaries, data, navigation, contract, device, errors and security, this skill wins. Inside a function — names, size, comments, error handling, tests, a new dependency — `clean-code` ([`../clean-code/`](../clean-code/SKILL.md)). On visual intent, the skill configured in `walkthrough.designSkill` of `sdd.config.json`.

## 2. Stack

React Native + TypeScript, Expo with **development builds**, Expo Router, TanStack Query, react-hook-form + Zod, and the first-party Expo modules for the device (SecureStore, SQLite, FileSystem, Camera, Notifications). Maestro for E2E. **A first-party Expo module comes before third-party native code**; a third-party library enters only for a need the first-party one does not cover, with the reason written down. Versions are never principles: verify the current stable, mutually compatible set when adopting.

## 3. Reference architecture: scope × type

Code is organised by **scope** (one per API resource, plus `shared`) and by **type**:

| Type | Is | May import |
|---|---|---|
| `feature-<journey>` | a journey: its screens, interaction state, composition of data | `ui`, `data-access`, `util`, `platform`; **never another `feature`** |
| `ui` | presentational component: props in, callbacks out | `ui`, `util` |
| `data-access` | the API delegation for one resource: calls, key factory, query and mutation hooks, local persistence of that resource | `data-access` of the same scope and of `shared`, `util`, `platform` |
| `util` | pure function | `util` |
| `platform` (`shared/platform/<capability>`) | a **domain-free driver** for one device capability: its interface and its implementation | `util` |

`platform` is to the **device** what the shared HTTP client is to the **network**: the single, generic way in. Everything that gives a capability a business meaning (which token to register, what to erase at logout) lives in a `data-access` or `feature` that uses the driver. `src/app` holds route files and the shell only. Detail: [`reference/module-anatomy.md`](reference/module-anatomy.md).

## 4. Boundaries

`feature` never imports `feature`; `ui` never fetches; `data-access` uses only its own scope and `shared`; `shared` imports no scope; `platform` knows no domain. The rules are lint constraints at `error`, each fired against a violation before adoption. If the repository also holds a web app, the two never import each other: only types generated from the API contract and pure utilities cross. Detail: [`reference/boundaries.md`](reference/boundaries.md).

## 5. The app follows the API

The API is the authority on rules, permissions, state and refusal messages. The app shows what the route delivers, validates **format** for quick feedback, reads permission and action state ready-made, and shows the message the API sent. Types are generated from the API's OpenAPI document. An installed version lives for months, so the app tolerates unknown fields and enum values and handles an "unsupported version" answer with an update screen. A rule duplicated on a device cannot be fixed by a deploy. Detail: [`reference/contract.md`](reference/contract.md).

## 6. Navigation and deep links

Route files are shells. Identity in the path, parameters validated by schema in the feature, verified Universal Links and App Links, one allowlist for links, pushes and scanned codes, re-authorisation by the API after opening. Detail: [`reference/navigation-and-deep-links.md`](reference/navigation-and-deep-links.md).

## 7. Data and state

TanStack Query owns server state with a key factory in the owning `data-access`; mutations invalidate the owner's keys; a screen hook holds interaction state; forms use react-hook-form + Zod; the session refreshes single-flight and tokens never enter the cache. Detail: [`reference/data-and-state.md`](reference/data-and-state.md).

## 8. Offline and storage

Offline is a **product decision**. Without it, the app is online and shows an offline state. With it: an explicit, minimal list of what is stored, the private area, one namespace per account, expiry issued by the API, erased at logout, transactional sync, and offline writes only with their own design. Detail: [`reference/offline-and-storage.md`](reference/offline-and-storage.md).

## 9. Device capabilities

Permissions asked in the context of the action and handled as journey states; scanned values and links as hostile input; push opt-in with a generic payload and an opaque id; every native API behind a `platform` driver. Detail: [`reference/device-capabilities.md`](reference/device-capabilities.md).

## 10. Errors, UI and accessibility

One filter for API messages; loading, empty, error and offline on every read; double submission blocked; VoiceOver and TalkBack complete the journeys; 44 pt and 48 dp targets; font scaling on; performance measured in release builds. Detail: [`reference/errors-and-feedback.md`](reference/errors-and-feedback.md) and [`reference/components-accessibility-and-performance.md`](reference/components-accessibility-and-performance.md).

## 11. Security

A public client: **no token where the app's JavaScript persists it or reads it back from storage** (refresh token in Keychain/Keystore, access token short-lived and only in memory); external sign-in with PKCE in the system browser; nothing sensitive in logs or telemetry; private data outside backup; no certificate pinning without a documented threat; rules mapped to OWASP MASVS. Detail: [`reference/security.md`](reference/security.md).

## 12. Testing and release

Each rule proven at the cheapest level (unit, component, native integration, E2E); camera, push, links, biometrics and protected storage proven on real devices in release builds; native changes ship through the stores, OTA only for JavaScript and assets compatible with the installed `runtimeVersion`; signed, staged updates with a tested rollback. Detail: [`reference/testing-and-release.md`](reference/testing-and-release.md).

## 13. Simplicity and dependencies

Use React Native, Expo and first-party Expo modules before third-party native code. Before adding or retaining a package, inventory imports, native configuration, permissions, build plugins and runtime use:

- remove a package with no current screen, journey, build or platform consumer;
- one solution per concern: one server-state cache, form validator, navigation mechanism, QR/scanner path and notification path unless a current flow proves a gap;
- a replacement removes the old package, config plugin, permission and native setup in the same work;
- a `platform` driver exists only for a device capability that current journeys use and need to fake or vary by OS. Do not wrap ordinary JavaScript libraries or native APIs with a pass-through driver;
- do not add offline, push, biometrics, background work, a generated mirror, a compatibility layer or a check "for later";
- a validator, generator or device check must run in the existing CI/test/release routine. A manual command nobody routinely runs is not protection;
- every native dependency records bundle/build impact, permissions, store declarations, maintenance state and rollback.

Run a deletion-first pass on every touched journey: remove dead screens, hooks, platform drivers, config plugins and dependencies, or record a current owner and consumer.

## 14. When NOT to follow it to the letter

- **Do not create a type ahead of time.** `ui/` and `util/` exist when they have content; a simple journey may be just `feature-` plus `data-access/`.
- **Do not wrap every library in a driver.** A `platform` driver exists for a device capability that journeys need to fake in tests or that behaves differently per OS.
- **Do not build offline, push or biometrics because this skill describes them.** They come from the spec; the skill only gives their shape.
- **Do not optimise without measuring**, and never from a debug build.
- Every exception is **documented with its reason** (PR, decision record or `TODO(<axis>): <reason>`).

## 15. Reference map

| Topic | File |
|---|---|
| The complete fictional set | `reference/worked-example.md` |
| Review items `MM-01` to `MM-10` | `reference/review-checklist.md` |
| Anatomy, what goes in each folder, the `platform` layer | `reference/module-anatomy.md` |
| Import rules and their lint configuration | `reference/boundaries.md` |
| Generated types, old installed versions | `reference/contract.md` |
| Routes, params, deep links | `reference/navigation-and-deep-links.md` |
| Query, keys, mutations, view model, forms, session | `reference/data-and-state.md` |
| Offline data, storage, expiry, wipe | `reference/offline-and-storage.md` |
| Permissions, camera, push, drivers | `reference/device-capabilities.md` |
| API message, loading, empty, error, update screens | `reference/errors-and-feedback.md` |
| Components, accessibility, performance | `reference/components-accessibility-and-performance.md` |
| Threats, MASVS mapping, tokens, telemetry | `reference/security.md` |
| Consent, identifiers, SDK inventory, store declarations, and data rights | `reference/privacy.md` |
| Tests, store builds, OTA | `reference/testing-and-release.md` |
| Compatibility, local migrations, staged releases, and rollback | `reference/versioning-and-releases.md` |
| Names, functions, comments, errors, clean tests, new packages | `../clean-code/` |

## 16. Provenance

The scope × type taxonomy and its boundaries come from the Nx library types (feature, ui, data-access, util), applied with plain folders and a lint rule; the `platform` type is the place for device drivers. Security is organised around OWASP MASVS; sign-in follows OAuth 2.0 for native apps (RFC 8252); testing and release follow the React Native and Expo documentation. The sources of each rule are listed at the end of its reference file.
