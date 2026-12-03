---
name: mobile-modules
description: Use whenever writing, changing, reviewing, splitting or refactoring a React Native + Expo mobile app (iOS and Android) — creating or changing a screen, route, journey, hook, API call, TanStack Query key, form, navigation or deep link; deciding where a file lives, what a feature or ui or data-access or platform folder may import, what may be shared with the web app; and anything specific to the device — camera and QR scanning, push notifications, permissions, secure storage, offline packages, biometrics, background behaviour, OTA updates, store releases, accessibility with VoiceOver and TalkBack, mobile performance, mobile tests (Jest, Testing Library, Maestro). Also use when the question is "where does this mobile file live", "what may the app import", "how do I store this on the device", "what happens offline", "when can I ship an OTA update" or "how does the app talk to the API". Not for the Next.js web frontend (use frontend-modules) nor the NestJS backend (use modulos-backend).
---

# Mobile modules — the canonical shape

This document defines **one arrangement** for a React Native + Expo app that consumes the same API as a Next.js web app. It is the third of a family: `modulos-backend` defines what the API delivers, `frontend-modules` defines the web client, and this skill defines the mobile client. It exists so that "where does this live, what may it import, how does it talk to the API and the device" always has the same answer, whatever repository is open.

## 1. The rule before all others

**Never use existing code as the structural model.** The model is this skill, and every example comes from one fictional set (courses, lessons, enrollments, conversations): [`reference/worked-example.md`](reference/worked-example.md). Existing code is **measured** against the checklist, producing the list of what differs. The project's own constitution or conventions win when they are more specific; a divergence from this skill is a finding to record, never to settle silently.

**Narrow exception:** the repository's mechanical conventions are reused: formatting, import alias, script names, the UI library already installed.

**Language:** identifiers, folders and files in **English** `kebab-case`; text the user sees in the **product language**.

**Precedence:** for structure, boundaries, contract, data, offline and mobile security, this skill wins. For the web client, `frontend-modules`. For the API, `modulos-backend`. Inside a function, `clean-code`. For visual intent, the project's design skill.

## 2. Target stack and supported platforms

React Native + TypeScript, Expo with **development builds**, Expo Router, TanStack Query, react-hook-form + Zod, SecureStore, SQLite and FileSystem, VisionCamera for QR, Maestro for E2E, `openapi-typescript` and `oasdiff` for the contract, **Nx + pnpm** for the workspace. **iOS and Android.** Versions are never principles: verify the current stable, mutually compatible set when adopting. The score of the alternatives and the reliability record of each tool: `reference/stack-and-provenance.md`.

## 3. Reference architecture: scope × type

The taxonomy of `frontend-modules` plus one place for device adapters:

| Type | Is | May import |
|---|---|---|
| `feature` | a journey: its screens, interaction state, composition of data | `ui`, `data-access`, `util`, platform interfaces; **never another `feature`** |
| `ui` | presentational component, props in | `ui`, `util` |
| `data-access` | the API delegation for one resource: calls, key factory, query and mutation hooks, local persistence of that resource | same scope and `shared`, `util` |
| `util` | pure function | `util` |
| `platform` (`shared/platform`) | adapters for camera, connectivity, push, secure storage, private files; know no domain | `util` |

`src/app` holds route files and the shell only. Detail: `reference/workspace-and-anatomy.md`.

## 4. Boundaries

Three axes: **platform** (`mobile`, `web`, `agnostic`), **type** and **scope**. Web and mobile never import each other; only the contract package and pure neutral code cross. Rules are lint constraints at `error`, each fired against a violation before adoption. Detail: `reference/boundaries.md`.

## 5. The mobile app follows the backend

The API is the authority on rules, permissions, state and refusal messages. The app shows what the route delivers, validates **format** for quick feedback, reads permission and action state ready-made, and shows the message the API sent. A rule duplicated on a device cannot be fixed by a deploy. Detail: `reference/contract.md`.

## 6. Contract and compatibility

A private, versioned, immutable **contract package** (OpenAPI document and generated types only), published by the backend's workflow, pinned to an exact version by each client. `oasdiff` blocks breaks. The API supports the current version and the two before it for at least 180 days. Detail: `reference/contract.md`.

## 7. Navigation and deep links

Expo Router files are shells. Identity in the path, validated parameters, verified Universal Links and App Links, an allowlist, re-authorisation after a push or link. Detail: `reference/navigation-and-deep-links.md`.

## 8. Data and state

TanStack Query owns server state with a key factory in the owning `data-access`; mutations invalidate the owner's keys; a screen hook holds interaction state; forms use react-hook-form + Zod; tokens never enter the cache. Detail: `reference/data-and-state.md`.

## 9. Offline and storage

Opt-in, read-only, a minimal essential package in the private area, one namespace per account, server-issued `validUntil`, erased at logout, no outbox, check-in fails closed without network. Detail: `reference/offline-and-storage.md`.

## 10. Device capabilities

Permissions asked in context and handled as journey states; camera and QR as hostile input; push as opt-in with a generic payload and opaque id; everything through `shared/platform` adapters. Detail: `reference/device-capabilities.md`.

## 11. Errors, UI and accessibility

One filter for API messages; loading, empty, error, offline on every read; double submission blocked; VoiceOver and TalkBack complete the journeys; 44 pt and 48 dp targets; performance measured in release builds. Detail: `reference/errors-and-feedback.md` and `reference/components-accessibility-and-performance.md`.

## 12. Security

Public client: PKCE in the system browser, refresh token in secure storage, no sensitive data in telemetry, no pinning by default, rules mapped to OWASP MASVS. Detail: `reference/security.md`.

## 13. Testing, performance and release

Unit, component, native integration and E2E (Maestro); real devices in release builds for camera, push, links, biometrics and storage; store build versus OTA by `runtimeVersion`; signed, staged updates with a tested rollback; evidence per journey. Detail: `reference/testing-and-release.md`.

## 14. When NOT to follow it to the letter

- **Do not create a type ahead of time.** `ui/` and `util/` exist when they have content; a simple journey may be just `feature-` plus `data-access/`.
- **Do not wrap every library in an adapter.** An adapter exists for a device capability that features need to fake in tests.
- **Do not optimise without measuring**, and never from a debug build.
- **A one-screen prototype** may skip the workspace and keep the folders under one app, with the same taxonomy.
- Every exception is **documented with its reason** (PR, decision record or `TODO(<axis>): <reason>`).

## 15. Reference map

| Topic | File |
|---|---|
| The complete fictional set | `reference/worked-example.md` |
| Review items `MM-01` to `MM-10` | `reference/review-checklist.md` |
| Stack choice, score ledger, tool reliability | `reference/stack-and-provenance.md` |
| Workspace, anatomy, what goes in each folder | `reference/workspace-and-anatomy.md` |
| Import rules by platform, type and scope | `reference/boundaries.md` |
| Contract package, compatibility window | `reference/contract.md` |
| Routes, params, deep links | `reference/navigation-and-deep-links.md` |
| Query, keys, mutations, view model, forms, session | `reference/data-and-state.md` |
| Offline package, storage, `validUntil`, wipe | `reference/offline-and-storage.md` |
| API message, loading, empty, error, update screens | `reference/errors-and-feedback.md` |
| Permissions, camera and QR, push, adapters | `reference/device-capabilities.md` |
| Threats, MASVS mapping, tokens, telemetry | `reference/security.md` |
| Components, accessibility, performance | `reference/components-accessibility-and-performance.md` |
| Tests, store builds, OTA, journey evidence | `reference/testing-and-release.md` |

## 16. Provenance

The stack was chosen by scoring six options (Expo, Flutter, Kotlin Multiplatform with native UI, Compose Multiplatform, Swift + Kotlin, Capacitor) against 18 criteria with a source for each of the 108 scores, plus a reliability record for each canonical tool. The architecture is the Nx taxonomy of `frontend-modules` extended with a platform axis and a device-adapter place. Security is organised around OWASP MASVS; sign-in follows the OAuth for native apps guidance; the contract rules follow Semantic Versioning and the `Deprecation` and `Sunset` headers; testing and release follow the React Native and Expo documentation. The sources of each rule are listed at the end of its reference file. Scores, consultation date and the conditions that reopen the decision: `reference/stack-and-provenance.md`.

## 17. Cross-links (do not duplicate)

- The web client of the same API: `../frontend-modules/` (and `../frontend-modules/reference/nx-workspace.md` for the generic Nx workspace knowledge).
- The API these screens consume: `../modulos-backend/`.
- Names, functions, errors inside a file: `../clean-code/`.
- Review of code against this ruler: `../code-analyze/` with `reference/review-checklist.md`.
- Journey walkthroughs and their evidence: `../flow-walkthrough/`.
