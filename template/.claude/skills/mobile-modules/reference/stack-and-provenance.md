# Stack and provenance

## Principle

The skill teaches **one** stack: **React Native + TypeScript, Expo with development builds, Expo Router**, inside an **Nx + pnpm** workspace, consuming the backend through a private, versioned **OpenAPI contract package**. Every other option is recorded here with the criterion it lost and the trigger that would reopen the decision. No framework version is a principle: the numbers below record the state on the consultation date (**2026-12-03**) and expire.

## Why

A stack chosen by habit cannot be defended or revisited. This file makes the choice auditable: the method, the full score ledger, the reliability record of each tool and the conditions that reopen it.

## Method

- Six candidates scored against the **same 18 criteria**, weight 1 each, score 1 to 5 (1 strong conflict, 5 direct fit). Maximum 90.
- A score is an **architectural inference** from the facts in the cited sources, not a benchmark. There is no representative benchmark for the journeys below, so nothing here claims measured performance.
- Cost is relative engineering effort in this project (`L`, `M`, `H`), not licence price.
- Every score carries a rationale, the iOS/Android difference that matters and a source key (S1 to S24, listed under "Source keys"). All rows were consulted on **2026-12-03**.
- Changing a score requires changing its rationale and source and recomputing the total.

## Decision

| # | Criterion | Expo | Flutter | KMP native UI | Compose MP | Native | Capacitor |
|---:|---|---:|---:|---:|---:|---:|---:|
| C01 | Nx + pnpm + Next, isolated | 5 | 2 | 3 | 3 | 2 | 5 |
| C02 | iOS + Android | 5 | 5 | 5 | 5 | 5 | 5 |
| C03 | Camera and QR | 5 | 4 | 5 | 3 | 5 | 4 |
| C04 | Push | 5 | 4 | 4 | 4 | 5 | 4 |
| C05 | WebSocket / chat | 5 | 5 | 5 | 5 | 4 | 5 |
| C06 | Deep links | 5 | 5 | 4 | 5 | 5 | 4 |
| C07 | Secure storage | 5 | 3 | 4 | 4 | 5 | 3 |
| C08 | SQLite and files offline | 5 | 4 | 4 | 4 | 5 | 3 |
| C09 | Accessibility | 4 | 4 | 5 | 4 | 5 | 3 |
| C10 | Performance on modest devices | 4 | 4 | 5 | 4 | 5 | 2 |
| C11 | Unit, component and E2E tests | 5 | 5 | 4 | 4 | 4 | 4 |
| C12 | Distribution and updates | 5 | 3 | 3 | 3 | 3 | 4 |
| C13 | Native modules | 4 | 4 | 4 | 4 | 5 | 3 |
| C14 | TypeScript OpenAPI contract | 5 | 2 | 2 | 2 | 1 | 5 |
| C15 | Independent web / mobile build | 5 | 5 | 5 | 5 | 5 | 4 |
| C16 | Maturity and lock-in | 4 | 4 | 4 | 3 | 5 | 4 |
| C17 | Team TypeScript experience | 5 | 2 | 2 | 2 | 1 | 5 |
| C18 | One verifiable canonical skill | 5 | 4 | 3 | 4 | 2 | 4 |
| | **Total / 90** | **86** | **69** | **71** | **68** | **72** | **71** |

Expo wins because it is the only candidate that scores 4 or more on every criterion that matters for the journeys (purchase and pass with QR, check-in with the camera, push, chat) while keeping one language, one contract package and one workspace. Native Swift + Kotlin is the closest rival on raw capability and loses on cost: two apps, two test suites, two generated API clients.

### Journeys by platform and relative cost

| Option | Purchase / QR pass | Check-in camera | Push | Chat | Private offline | Relative cost and platform difference |
|---|---|---|---|---|---|---|
| Expo | one TS code base; official modules | VisionCamera, tested in release | one API; APNs and FCM remain underneath | JS WebSocket | SQLite, files and SecureStore are official | low; native configuration differs per platform |
| Flutter | one Dart code base | official camera; QR needs a package | plugin or service | Dart WebSocket | mature packages, partly external | medium; new language and toolchain |
| KMP native UI | shared logic, two UIs | native APIs | native adapters | Ktor | SQLDelight and adapters | high; UI, accessibility and release duplicated |
| Compose MP | shared UI and logic | per-platform interop | native adapters | Ktor | SQLDelight and adapters | medium-high; iOS needs extra validation |
| Native | two implementations | maximum control | direct APIs | two clients | direct APIs | high; two teams, suites and API clients |
| Capacitor | packaged web app | plugin plus WebView risk | official plugin | WebView WebSocket | filesystem; vault and SQLite added | medium; larger performance and accessibility risk |

Expo covers the four journeys on both systems without promising identical native behaviour: permissions, push, links, storage and publishing are still tested per platform.

### Alternatives and what would reopen the decision

| Alternative | Lost on | Returns to the contest when |
|---|---|---|
| Flutter | new language and toolchain (C17), separate Dart API client (C14), weaker fit in the Nx workspace (C01) | the team already masters Flutter and the reliability of the critical Dart tools beats that of the React Native ones |
| KMP with native UI | two UIs, Kotlin plus Swift skills, separate client (C14, C17) | camera, background work or synchronisation demand native control; the best escape hatch |
| Compose Multiplatform | iOS maturity, camera interop (C03, C09, C16) | iOS support and the camera edge are validated by the team |
| Swift + Kotlin | two apps and two rulers (C14, C17, C18) | a hardware or background requirement is incompatible with Expo and a dedicated native team exists |
| Capacitor | WebView performance and accessibility (C09, C10) | the product shrinks to content and forms, and its critical plugins pass the reliability criteria |

**Triggers that reopen the stack** (any one):

1. the scanner fails on release binaries or on the target devices;
2. an essential SDK does not support the React Native architecture or Expo version in use;
3. continuous camera processing or background work exceeds what the canonical libraries document;
4. VoiceOver or TalkBack cannot complete the critical journeys;
5. the organisation decides to staff Swift and Kotlin teams and prioritise native control.

## Workspace tool: Nx, not Turborepo

Nx is canonical for the client workspace (web + mobile):

- `@nx/enforce-module-boundaries` enforces boundaries by tags at lint time and is stable. Turborepo's `turbo boundaries` is experimental and sees only packages and `package.json` files.
- The Nx project graph comes from the real imports; Turborepo's comes from declared dependencies.
- Official plugins for Expo, React Native, Next and Gradle cover the stack and the native escape hatch.
- `nx migrate` and generators keep the toolchain current and create projects already tagged.
- The scope × type taxonomy of `frontend-modules` is the Nx taxonomy, so the ruler and the tool coincide.

**Turborepo would be the right choice** for a small, JavaScript-only monorepo whose pain is cache and parallelism, with a team that wants minimal configuration. It is simpler and does not impose architecture. The generic Nx knowledge lives in `frontend-modules/reference/nx-workspace.md`; this skill adds only what is mobile-specific.

## Canonical dependencies

The skill prescribes these tools for a new app. For each, verify the current **stable, mutually compatible** version before adopting; no version is a principle.

| Responsibility | Tool | Why |
|---|---|---|
| Routes | Expo Router | the router of the chosen ecosystem; route files stay shells |
| Server state | TanStack Query | explicit cache semantics, same rule as the web; never the offline database |
| Forms and format | react-hook-form + Zod | form state isolated from server state; format validated without recreating API rules |
| Small secrets | Expo SecureStore | Keychain and Keystore behind one API |
| Offline package | Expo SQLite + Expo FileSystem | durable private storage; each covers a different responsibility |
| QR scanning | VisionCamera (Object Output on iOS, Barcode Scanner with ML Kit on Android) | see the reliability record |
| Contract types | `openapi-typescript` | types only, no runtime |
| Contract break gate | `oasdiff` | blocks incompatible OpenAPI changes |
| E2E | Maestro | black-box, readable flows, lowest setup cost |
| Component tests | Jest + React Native Testing Library | the standard pair for React Native |
| Workspace | Nx + pnpm | see above |

Swapping a tool needs a new reliability record and a note here.

## Tool reliability

A tool is canonical only if it meets **six criteria**, each with a source and date:

1. an identified maintainer (a company or team with succession, not a personal project alone);
2. an open licence compatible with commercial use;
3. a recent stable release inside the support cycle of the current Expo and React Native;
4. wide production use, declared by the project or recommended by the Expo or React Native documentation (no invented numbers);
5. documented compatibility with the current Expo (development build, config plugin) and the current React Native architecture;
6. no critical defect open without a workaround on the adopted version, checked in the official issue tracker.

A tool that fails a criterion without a documented workaround leaves the canonical list and becomes an alternative.

**Method of the check on 2026-12-03:** versions, licences, publication dates and maintainers come from the npm registry and the GitHub repository metadata. Criterion 6 was checked by searching each tracker for open issues with *crash*, *data loss* or *security* in the title, sorted by reactions, and reading the matches that touch the adopted code path. This is a bounded check, not an audit: repeat it when adopting.

| Tool | Maintainer | Licence | Stable release seen (date) | Production use | Compatibility | Open critical defect | Verdict |
|---|---|---|---|---|---|---|---|
| Expo (SDK) | Expo team (`expo/expo`) | MIT | 58.1.1 (2026-12-02) | the documented default for React Native apps | is the reference | none on the used modules; `#52173` (background-task crash with R8 on Android release) does not touch used modules | CANONICAL |
| React Native | Meta and the community (`react/react-native`) | MIT | 0.88.1 (2026-10-27) | the platform itself | is the reference | open crash reports exist on any large platform; none blocks the used paths | CANONICAL |
| Expo Router | Expo team | MIT | 58.0.34 (2026-12-02) | Expo's official router | ships with the SDK | none found | CANONICAL |
| TanStack Query | TanStack (Tanner Linsley and maintainers) | MIT | 5.108.4 (2026-11-23) | documented React Native support | works on React Native | `#12729` (error-boundary reset crash, React 19) concerns a hook the skill does not prescribe | CANONICAL |
| react-hook-form | Bill Luo and contributors | MIT | 7.92.0 (2026-11-11) | documents React Native usage | works with `Controller` | none found | CANONICAL |
| Zod | Colin McDonnell | MIT | 4.6.7 (2026-10-12) | widely used with Expo and Next | pure TypeScript | none found | CANONICAL |
| Expo SecureStore | Expo team | MIT | 58.0.3 (2026-11-11) | first-party module | versioned with the SDK | none found | CANONICAL |
| Expo SQLite | Expo team | MIT | 58.0.18 (2026-11-17) | first-party module | versioned with the SDK | none found | CANONICAL |
| Expo FileSystem | Expo team | MIT | 58.0.16 (2026-12-02) | first-party module | versioned with the SDK | none found | CANONICAL |
| VisionCamera | Margelo (`margelo/react-native-vision-camera`) | MIT | 5.2.5 (2026-11-25) | documents Expo installation through a config plugin | needs `react-native-nitro-modules` (>= 0.37.2) and `react-native-nitro-image` as peers | `#4211` (iOS 17.7 and 18.x crash in the **photo output** initialiser) is open; the scanner path uses Object Output and the ML Kit scanner, not the photo output. Reconfirm on adoption. | CANONICAL for QR |
| Expo Camera | Expo team | MIT | 58.0.14 (2026-10-28) | first-party module | versioned with the SDK | `#52274` and `#52145` (scanner in Android release builds with R8) were **closed as completed on 2026-10-27**; `expo-camera` 58.0.13 and 58.0.14 were published afterwards | ALTERNATIVE |
| `openapi-typescript` | openapi-ts community (`openapi-ts/openapi-typescript`) | MIT | 7.13.0 (2026-02-11); last commit 2026-11-29 | widely used to type OpenAPI clients | pure TypeScript generator | open issues are feature requests and edge cases of schema features; none found that blocks type generation | CANONICAL |
| `oasdiff` | oasdiff organisation | Apache-2.0 | v1.41.0 (2026-11-25) | open-source CLI and GitHub Action used for OpenAPI breaking-change checks | runs on OpenAPI files, independent of the stack | none found | CANONICAL |
| Maestro | mobile.dev (`mobile-dev-inc/Maestro`) | Apache-2.0 | cli-2.13.0 (2026-11-27) | documents Expo and React Native usage | black-box, works on release builds | none found that blocks mobile flows | CANONICAL |
| Nx and `@nx/expo` | Nrwl (`nrwl/nx`) | MIT | 24.1.0 (2026-11-27) | documents the Expo and React Native plugins | plugin versioned with Nx | open crashes concern batch mode and generators, not lint or the project graph | CANONICAL |
| React Native Testing Library | Callstack and the Testing Library organisation | MIT | 14.1.1 (2026-12-01) | the standard component-test library | targets the current React Native | none found | CANONICAL |

**Why VisionCamera stays canonical.** At the time the stack was decided, `expo-camera` had an open regression: the scanner did not fire in Android release builds with R8. On the consultation date both reports are closed as completed, so the decision to demote `expo-camera` no longer rests on an open defect. VisionCamera stays canonical because it also passes all six criteria and exposes the platform scanners directly (Object Output on iOS, ML Kit on Android). Reverting to `expo-camera` is allowed when its adopted version is verified against the Android release build with R8 enabled. Either way, scanning must be proven on a **release** build, because the Expo SDK enabled R8 minification for Android release by default and that change broke more than one module.

## Parity with the sibling skills

Each guarantee of the sibling skills, matched to where this skill provides its mobile equivalent. No row is open.

| Guarantee | `frontend-modules` | `modulos-backend` | `mobile-modules` |
|---|---|---|---|
| A rule before all others: no existing code as the model, one fictional set, precedence | The rule before all others | A regra que vem antes de todas | `SKILL.md` section 1 |
| One canonical arrangement | scope × type | three layers and the physical arrangement | `SKILL.md` section 3; `workspace-and-anatomy.md` |
| Boundaries enforced by lint, fired against a violation | Boundaries, enforced by lint | table ownership, ports declared by the consumer | `boundaries.md`; `MM-02.*` |
| The client follows the backend | The frontend follows the backend | operations vocabulary and errors | `contract.md`; `MM-03.*` |
| Contract kept in sync | generated client, `oasdiff` in CI | OpenAPI is the source | `contract.md` (package, pinning, window) |
| Data with an owner | server by default, Query keys, mutations, view model | writes: one transaction, one owner | `data-and-state.md`; `MM-05.*` |
| Navigation and shareable state | URL: identity in the path | route naming | `navigation-and-deep-links.md`; `MM-04.*` |
| Errors, loading, empty | Errors, loading and empty | Erros | `errors-and-feedback.md`; `MM-06.1` to `MM-06.3` |
| Security | Security | Segurança, personal data | `security.md`; `MM-07.*` |
| Components and accessibility | Components | not applicable | `components-accessibility-and-performance.md`; `MM-06.4` to `MM-06.8` |
| Performance measured, not guessed | do not optimise without measuring | Desempenho: consulta, cache e fila | `components-accessibility-and-performance.md`; `MM-06.8` |
| Observability without personal data | not applicable | Observabilidade | `security.md`; `testing-and-release.md` (telemetry) |
| Tests | tests in the components reference | tests in the module references | `testing-and-release.md`; `MM-10.*` |
| What is specific to the runtime | not applicable | not applicable | `device-capabilities.md`, `offline-and-storage.md`; `MM-07.*`, `MM-08.*`, `MM-09.*` |
| Worked example | worked-example | exemplo trabalhado | `worked-example.md` |
| Reference map | Reference map | Mapa de referência | `SKILL.md` section 15 |
| Provenance | Provenance | Procedência | `SKILL.md` section 16; this file |
| When not to follow to the letter | When NOT to follow it to the letter | Quando NÃO seguir ao pé da letra | `SKILL.md` section 14 |
| Cross-links, no duplication | Cross-links | Cross-links | `SKILL.md` section 17; each reference |
| Review checklist with stable IDs | checklists per reference | checklists per reference | `review-checklist.md` (`MM-01` to `MM-10`) |

## Source keys

- **S1** [Expo monorepos](https://docs.expo.dev/guides/monorepos)
- **S2** [Nx with Expo](https://nx.dev/docs/technologies/react/expo/introduction)
- **S3** [React Native documentation](https://reactnative.dev/docs/getting-started)
- **S4** [Expo Camera](https://docs.expo.dev/versions/latest/sdk/camera/)
- **S5** [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)
- **S6** [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)
- **S7** [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)
- **S8** [React Native accessibility](https://reactnative.dev/docs/accessibility)
- **S9** [Expo runtime versions](https://docs.expo.dev/eas-update/runtime-versions/)
- **S10** [Nx multi-language support](https://nx.dev/docs/features/multi-language-support)
- **S11** [Flutter documentation](https://docs.flutter.dev/)
- **S12** [Kotlin Multiplatform](https://kotlinlang.org/docs/multiplatform/kmp-overview.html)
- **S13** [Compose Multiplatform](https://kotlinlang.org/docs/multiplatform/compose-multiplatform.html)
- **S14** [Apple developer documentation](https://developer.apple.com/documentation/)
- **S15** [Android developers](https://developer.android.com/)
- **S16** [Capacitor](https://capacitorjs.com/docs)
- **S17** [OpenAPI Generator](https://openapi-generator.tech/docs/generators/)
- **S18** [Flutter testing](https://docs.flutter.dev/testing/overview)
- **S19** [Ktor WebSockets](https://ktor.io/docs/client-websockets.html)
- **S20** [SQLDelight](https://cashapp.github.io/sqldelight/)
- **S21** [Expo linking](https://docs.expo.dev/linking/overview/)
- **S22** [Nx module boundaries](https://nx.dev/docs/features/enforce-module-boundaries)
- **S23** [VisionCamera](https://visioncamera.margelo.com/docs) and [Barcode Scanner vs Object Output](https://visioncamera.margelo.com/docs/barcode-scanner-vs-object-output)
- **S24** [expo/expo#52274, scanner in Android release builds with R8 (closed 2026-10-27)](https://github.com/expo/expo/issues/52274)

## Score ledger

All 108 scores, consulted 2026-12-03. Cost `L`, `M` or `H`. "project decision" means the criterion measures the team, not a technology.

### Expo: 86

| ID | Score/cost | Rationale | iOS/Android delta | Sources |
|---|---|---|---|---|
| C01 | 5/L | direct pnpm monorepo support and an Nx plugin | Metro and native configuration per target | S1, S2 |
| C02 | 5/L | React Native and Expo target both platforms | publishing and permissions differ | S3 |
| C03 | 5/L | VisionCamera through a config plugin uses AVFoundation and CameraX; `expo-camera` is the alternative | Object Output exists only on iOS; Android uses ML Kit | S23, S24, S4 |
| C04 | 5/L | one Expo API for registration and delivery | APNs and FCM stay distinct | S5 |
| C05 | 5/L | JS WebSocket and a direct TypeScript ecosystem | lifecycle and background differ | S3 |
| C06 | 5/L | Expo Linking and Router cover verified links | AASA and assetlinks are distinct | S21 |
| C07 | 5/L | SecureStore abstracts Keychain and Keystore | backup and key accessibility differ | S6 |
| C08 | 5/L | official SQLite and file modules | protection and backup differ | S7 |
| C09 | 4/M | semantics map to VoiceOver and TalkBack | behaviour needs validation per OS | S8 |
| C10 | 4/M | native UI with a JS thread; measuring is mandatory | Android devices vary more | S3 |
| C11 | 5/L | Jest and RNTL plus cross-platform builds and E2E | integrations need devices per OS | S3, S18 |
| C12 | 5/L | stores plus `runtimeVersion` and compatible OTA | review and rollout differ | S9 |
| C13 | 4/M | development builds and custom modules give an escape | package support may diverge | S3 |
| C14 | 5/L | consumes a TypeScript package directly | none | S17 |
| C15 | 5/L | distinct Nx projects, tags and affected | separate iOS and Android targets | S2, S22 |
| C16 | 4/M | React Native and Expo are mature; Expo conventions are moderate lock-in | native ecosystem differs | S3 |
| C17 | 5/L | same language as the team and the web app | none | project decision |
| C18 | 5/L | one stack, one taxonomy, a reviewable checklist | native exceptions are explicit | S2, S3 |

### Flutter: 69

| ID | Score/cost | Rationale | iOS/Android delta | Sources |
|---|---|---|---|---|
| C01 | 2/H | Dart and pub stay parallel to Nx and pnpm; Nx only orchestrates | build toolchain per target | S10, S11 |
| C02 | 5/L | both are official targets | plugins and configuration differ | S11 |
| C03 | 4/M | official camera; QR usually needs an extra package | plugin support per target | S11 |
| C04 | 4/M | mature plugins, not a single core | APNs and FCM separate | S11 |
| C05 | 5/L | WebSocket supported in Dart | background differs | S11 |
| C06 | 5/L | router supports deep links | association per OS | S11 |
| C07 | 3/M | secure storage depends on an external package | Keychain and Keystore differ | S11 |
| C08 | 4/M | mature SQLite and files, partly external | paths and backup differ | S11 |
| C09 | 4/M | mature semantics, own renderer | screen readers per OS | S11 |
| C10 | 4/M | compiled with its own renderer; still needs a baseline | GPU and devices vary | S11 |
| C11 | 5/L | official unit, widget and integration tests | device tests per platform | S18 |
| C12 | 3/M | stores and CI without an equivalent official OTA policy | separate pipelines | S11 |
| C13 | 4/M | plugins, channels and FFI give an escape | plugins may diverge | S11 |
| C14 | 2/H | needs a separate Dart client | none | S17 |
| C15 | 5/M | separate toolchain allows independent targets | jobs per target | S10, S11 |
| C16 | 4/M | mature; lock-in to Dart, widgets and the renderer | visual behaviour per OS | S11 |
| C17 | 2/H | new language and ecosystem | none | project decision |
| C18 | 4/M | one skill is feasible but outside the current TypeScript skills | plugins need exceptions | S11 |

### KMP with native UI: 71

| ID | Score/cost | Rationale | iOS/Android delta | Sources |
|---|---|---|---|---|
| C01 | 3/H | Gradle enters the graph; Xcode stays parallel | iOS is not an equivalent Gradle task | S10, S12 |
| C02 | 5/M | shares logic and keeps native UIs | two UIs | S12 |
| C03 | 5/M | direct access to native APIs | AVFoundation vs CameraX | S14, S15 |
| C04 | 4/M | adapters over native APIs | APNs vs FCM | S14, S15 |
| C05 | 5/M | Ktor WebSocket is multiplatform | UI lifecycle differs | S19 |
| C06 | 4/M | configuration and routing per platform | Universal Links vs App Links | S14, S15 |
| C07 | 4/M | common interface, Keychain and Keystore implementations | separate native code | S14, S15 |
| C08 | 4/M | SQLDelight and files through adapters | paths and protection differ | S20 |
| C09 | 5/H | native UI uses the complete APIs | two implementations and test sets | S14, S15 |
| C10 | 5/H | native UI and direct control | optimisation per platform | S14, S15 |
| C11 | 4/H | common tests plus two UI suites | different tools | S12, S14, S15 |
| C12 | 3/H | separate native pipelines | stores and signing differ | S14, S15 |
| C13 | 4/M | strong interop, with Swift and Kotlin limits | language boundary larger on iOS | S12, S14 |
| C14 | 2/H | a Kotlin client separate from the TypeScript package | Swift wrappers on iOS | S17 |
| C15 | 5/H | projects and targets are naturally separate | two pipelines | S10, S12 |
| C16 | 4/M | KMP is mature for logic; interop still evolves | the Swift boundary is bigger | S12 |
| C17 | 2/H | needs Kotlin and native Swift UI | different skills | project decision |
| C18 | 3/H | one skill would govern two UIs | rules differ per OS | S12 |

### Compose Multiplatform: 68

| ID | Score/cost | Rationale | iOS/Android delta | Sources |
|---|---|---|---|---|
| C01 | 3/H | Gradle integrates partly; pnpm and Next stay parallel | iOS distribution through Xcode | S10, S13 |
| C02 | 5/M | shared UI on both targets | iOS maturity is lower | S13 |
| C03 | 3/H | camera and QR need specific interop | different APIs | S13, S14, S15 |
| C04 | 4/M | native adapters are still needed | APNs and FCM | S13, S14, S15 |
| C05 | 5/M | Ktor works on both | lifecycle differs | S19 |
| C06 | 5/M | shareable navigation with native configuration | association per OS | S13 |
| C07 | 4/M | Keychain and Keystore adapters | implementation per platform | S14, S15 |
| C08 | 4/M | SQLDelight and files through adapters | paths and backup differ | S20 |
| C09 | 4/H | supported; iOS needs reinforced validation | VoiceOver is the younger edge | S13 |
| C10 | 4/M | compiled; the Compose and Skia layer needs a baseline | iOS is more sensitive | S13 |
| C11 | 4/M | common tests; E2E stays per platform | different tools | S13 |
| C12 | 3/H | native stores and pipelines | signing per OS | S14, S15 |
| C13 | 4/M | interop exists, but capabilities remain adapters | new APIs arrive at different paces | S13 |
| C14 | 2/H | Kotlin client, not the TypeScript package | none | S17 |
| C15 | 5/M | separate targets | iOS and Android jobs | S10, S13 |
| C16 | 3/H | the younger iOS UI raises risk and lock-in | larger on iOS | S13 |
| C17 | 2/H | Kotlin is new to the team | some Swift may remain | project decision |
| C18 | 4/M | one UI helps one skill; native edges stay explicit | iOS and Android exceptions | S13 |

### Swift + Kotlin native: 72

| ID | Score/cost | Rationale | iOS/Android delta | Sources |
|---|---|---|---|---|
| C01 | 2/H | Xcode and Gradle sit outside the pnpm flow; Nx only orchestrates | entirely different toolchains | S10, S14, S15 |
| C02 | 5/H | maximum support on each platform | two implementations | S14, S15 |
| C03 | 5/H | direct APIs and hardware control | AVFoundation vs CameraX | S14, S15 |
| C04 | 5/H | direct APIs | APNs vs FCM | S14, S15 |
| C05 | 4/H | two WebSocket clients | lifecycle and libraries differ | S14, S15 |
| C06 | 5/H | direct support | Universal Links vs App Links | S14, S15 |
| C07 | 5/H | direct Keychain and Keystore | different APIs | S14, S15 |
| C08 | 5/H | native Room, SQLite and files | APIs and protection differ | S14, S15 |
| C09 | 5/H | full access to the APIs | two suites | S14, S15 |
| C10 | 5/H | maximum control and profiling | duplicated optimisation | S14, S15 |
| C11 | 4/H | excellent tools, duplicated | XCTest vs Android tests | S14, S15 |
| C12 | 3/H | traditional store pipelines | two chains | S14, S15 |
| C13 | 5/H | maximum compatibility | nothing shared | S14, S15 |
| C14 | 1/H | two clients, neither runs TypeScript | Swift and Kotlin separate | S17 |
| C15 | 5/H | independent projects by nature | two pipelines | S14, S15 |
| C16 | 5/H | least framework lock-in | lock-in to the platforms is intended | S14, S15 |
| C17 | 1/H | two new skills | distinct teams | project decision |
| C18 | 2/H | two skills in practice | duplicated rules | S14, S15 |

### Capacitor: 71

| ID | Score/cost | Rationale | iOS/Android delta | Sources |
|---|---|---|---|---|
| C01 | 5/L | TypeScript, pnpm and Nx fit naturally with a separate web-mobile app | native shells differ | S2, S16 |
| C02 | 5/L | iOS and Android are official | different WebViews | S16 |
| C03 | 4/M | official plugin; the WebView runtime adds risk | APIs and plugins per OS | S16 |
| C04 | 4/M | official plugin | APNs and FCM underneath | S16 |
| C05 | 5/L | direct web WebSocket | WebView background differs | S16 |
| C06 | 4/M | App plugin plus native configuration | association per OS | S16 |
| C07 | 3/M | Preferences is not a vault; an extra solution is needed | Keychain and Keystore plugin | S16 |
| C08 | 3/M | official filesystem; SQLite is external | paths and plugins differ | S16 |
| C09 | 3/H | WebView semantics mixed with native controls | WKWebView vs Android WebView | S16 |
| C10 | 2/H | scanner, lists and chat depend on the WebView | engines and devices vary | S16 |
| C11 | 4/M | strong web tests; native E2E is extra | drivers per OS | S16 |
| C12 | 4/M | stores plus web asset updates | native changes need a binary | S16 |
| C13 | 3/M | depends on plugins and the bridge | quality per plugin and OS | S16 |
| C14 | 5/L | consumes the TypeScript package directly | none | S17 |
| C15 | 4/L | the web-mobile app can be a separate project | the sync step adds work | S2, S16 |
| C16 | 4/M | open and web-based; plugins create dependency | WebViews differ | S16 |
| C17 | 5/L | reuses TypeScript | none | project decision |
| C18 | 4/M | clear TypeScript rules with a plugin matrix | native exceptions per OS | S16 |

## Example

To check a total, add the 18 scores of a candidate. Expo: `5+5+5+5+5+5+5+5+4+4+5+5+4+5+5+4+5+5 = 86`.

## Checklist

- Every candidate has 18 scores with rationale, delta and source.
- Every total recomputes from its rows.
- Every canonical tool has a reliability row with the six criteria; a failing tool is an alternative.
- No version number is stated as a rule outside the reliability table.
- Reopen triggers are listed and unchanged unless the decision is reopened.

## Cross-links

- Workspace and Nx knowledge: [`workspace-and-anatomy.md`](workspace-and-anatomy.md), `../../frontend-modules/reference/nx-workspace.md`.
- Release testing of the scanner: [`testing-and-release.md`](testing-and-release.md).
- Device capabilities: [`device-capabilities.md`](device-capabilities.md).
