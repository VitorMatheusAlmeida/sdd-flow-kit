# Review checklist

## Principle

A review walks this checklist **item by item** and cites the ID and the piece. Each item has one observable statement, the document that owns it, a conformant example, a minimal violation and a source or decision. IDs are stable: never renumbered, never reused. Security items are never downgraded to a preference.

## Why

A stable ID turns a review comment into a rule anyone can look up, and lets tests prove that each rule fires.

## How to cite

```text
<file>:<line> violates MM-02.3 (reference/boundaries.md): UI imports data-access and fetches server data.
```



## MM-01 Anatomy

- [ ] **MM-01.1** A route file only reads params and renders a feature. Owner: [`workspace-and-anatomy.md`](workspace-and-anatomy.md). Conformant: a page that renders `<EnrollmentPassScreen id>`. Violation: a route file that calls the API or holds a rule. Source: decision: route as shell.
- [ ] **MM-01.2** Every file lives in `<scope>/<type>` or `shared/<type>`. Owner: [`workspace-and-anatomy.md`](workspace-and-anatomy.md). Conformant: `enrollments/ui/enrollment-pass-card.tsx`. Violation: `src/components/PassCard.tsx` at the top level. Source: decision: scope × type.
- [ ] **MM-01.3** One scope per API resource, and `shared` imports no scope. Owner: [`workspace-and-anatomy.md`](workspace-and-anatomy.md). Conformant: `shared/ui` with no scope import. Violation: `shared/ui` importing `enrollments/`. Source: decision: one owner per resource.
- [ ] **MM-01.4** Native folders are generated; configuration and plugins are edited instead. Owner: [`workspace-and-anatomy.md`](workspace-and-anatomy.md). Conformant: an app config plugin sets a permission string. Violation: a hand edit in a generated `ios/` folder, undocumented. Source: Expo continuous native generation.
- [ ] **MM-01.5** Identifiers and folders are English `kebab-case`; user text is in the product language. Owner: [`workspace-and-anatomy.md`](workspace-and-anatomy.md). Conformant: `feature-check-in/` with a pt-BR label. Violation: `feature-conferir-entrada/`. Source: decision: language rule.
## MM-02 Boundaries

- [ ] **MM-02.1** A `feature` does not import another `feature`. Owner: [`boundaries.md`](boundaries.md). Conformant: two journeys each assemble `ui` + `data-access`. Violation: `feature-pass` imports `feature-check-in`. Source: Nx module boundaries.
- [ ] **MM-02.2** A `data-access` imports only its own scope, `shared` and `util`. Owner: [`boundaries.md`](boundaries.md). Conformant: `enrollments/data-access` uses `shared/data-access/api`. Violation: `enrollments/data-access` imports `courses/data-access`. Source: decision: one key owner.
- [ ] **MM-02.3** A `ui` does not import `data-access`, `feature` or `platform`. Owner: [`boundaries.md`](boundaries.md). Conformant: a card that receives props. Violation: a card that calls `useEnrollmentPass`. Source: decision: presentational ui.
- [ ] **MM-02.4** A `util` imports only `util`. Owner: [`boundaries.md`](boundaries.md). Conformant: a pure date formatter. Violation: a formatter that reads storage. Source: decision: pure util.
- [ ] **MM-02.5** `shared` imports no scope. Owner: [`boundaries.md`](boundaries.md). Conformant: `shared/util` with no scope import. Violation: `shared/util` importing `courses/util`. Source: decision: shared is neutral.
- [ ] **MM-02.6** A platform adapter knows no domain. Owner: [`device-capabilities.md`](device-capabilities.md). Conformant: `scanner.ts` with a generic interface. Violation: `scanner.ts` importing an enrollment type. Source: decision: adapters are neutral.
- [ ] **MM-02.7** Mobile code does not import web code or a `platform:web` project. Owner: [`boundaries.md`](boundaries.md). Conformant: a mobile feature using a neutral util. Violation: a mobile feature importing `libs/web/...`. Source: Nx module boundaries.
- [ ] **MM-02.8** A neutral utility imports no React Native, DOM, network, storage or cache. Owner: [`boundaries.md`](boundaries.md). Conformant: a pure `formatCpf` helper. Violation: a neutral util importing `react-native`. Source: decision: agnostic means pure.
- [ ] **MM-02.9** No import cycles and no `index.ts` barrel per folder. Owner: [`boundaries.md`](boundaries.md). Conformant: direct file imports. Violation: `enrollments/ui/index.ts` re-exporting the folder. Source: Nx module boundaries.
## MM-03 Backend and contract

- [ ] **MM-03.1** Permissions, stages and action states are read from the API, not deduced. Owner: [`contract.md`](contract.md). Conformant: `pass.canCheckIn` from the response. Violation: `role === 'staff' && date < today` computed on the device. Source: decision: API is the authority.
- [ ] **MM-03.2** The contract package version is pinned exactly. Owner: [`contract.md`](contract.md). Conformant: `"@acme/api-contract": "3.4.1"`. Violation: `"^3.4.1"` or `latest`. Source: Semantic Versioning, lockfile integrity.
- [ ] **MM-03.3** Types come from the contract package; no hand-written duplicate of a response. Owner: [`contract.md`](contract.md). Conformant: `paths[...]['responses']['200']`. Violation: an `interface PassResponse` typed by hand. Source: openapi-typescript.
- [ ] **MM-03.4** Only `data-access` and the shared transport import the contract and the transport. Owner: [`contract.md`](contract.md). Conformant: `enrollments.api.ts` imports the types. Violation: a `feature` imports `@acme/api-contract` or the HTTP client. Source: decision: one owner per call.
- [ ] **MM-03.5** Unknown fields and enum values are tolerated, with a fallback branch. Owner: [`contract.md`](contract.md). Conformant: `default:` branch in a status switch. Violation: a `switch` that throws on a new status. Source: additive changes inside a major.
- [ ] **MM-03.6** A rejected client version leads to a blocking update screen with a clear message. Owner: [`contract.md`](contract.md). Conformant: `<UpdateRequired storeUrl>` on a version error. Violation: a generic error toast. Source: compatibility window decision.
## MM-04 Navigation and links

- [ ] **MM-04.1** Resource identity lives in the path. Owner: [`navigation-and-deep-links.md`](navigation-and-deep-links.md). Conformant: `/matriculas/[id]/passe`. Violation: `/passe?enrollment=...&user=...` carrying identity in state. Source: Expo Router.
- [ ] **MM-04.2** External parameters are validated by a schema, with a safe failure. Owner: [`navigation-and-deep-links.md`](navigation-and-deep-links.md). Conformant: `safeParse` then a not-found screen. Violation: `const id = params.id as string` used directly. Source: decision: input is untrusted.
- [ ] **MM-04.3** Transient state is not in the route. Owner: [`navigation-and-deep-links.md`](navigation-and-deep-links.md). Conformant: modal state in the view model. Violation: `?modalOpen=true`. Source: decision: routes are shareable state.
- [ ] **MM-04.4** Links that open the app are verified Universal Links and App Links. Owner: [`navigation-and-deep-links.md`](navigation-and-deep-links.md). Conformant: association files served and verified. Violation: a custom scheme as the only entry. Source: Android App Links, Apple Universal Links.
- [ ] **MM-04.5** A route opened from a push or a link re-authorises through the API. Owner: [`navigation-and-deep-links.md`](navigation-and-deep-links.md). Conformant: the pass is fetched with the session. Violation: the app renders data embedded in the link. Source: decision: a link never grants access.
- [ ] **MM-04.6** Hosts and paths the app opens come from an allowlist. Owner: [`navigation-and-deep-links.md`](navigation-and-deep-links.md). Conformant: `parseOpenPassLink` accepts known paths. Violation: `router.push(url)` of an arbitrary string. Source: OAuth native apps, link hijack.
## MM-05 Data and state

- [ ] **MM-05.1** One owner per cache key, with a factory in its `data-access`. Owner: [`data-and-state.md`](data-and-state.md). Conformant: `enrollmentKeys.pass(id)`. Violation: `['pass', id]` written inline in a feature. Source: TanStack Query practice.
- [ ] **MM-05.2** Server data is not stored in `useState` or a global store. Owner: [`data-and-state.md`](data-and-state.md). Conformant: `useQuery` result used directly. Violation: `useEffect(() => fetch().then(setPass))`. Source: decision: cache has an owner.
- [ ] **MM-05.3** Mutations live in `data-access` and invalidate the owner's keys. Owner: [`data-and-state.md`](data-and-state.md). Conformant: `usePurchaseEnrollment` invalidates `enrollmentKeys.all`. Violation: a `feature` calls `fetch` and refetches by hand. Source: TanStack Query practice.
- [ ] **MM-05.4** A journey with behaviour has a screen hook testable without rendering. Owner: [`data-and-state.md`](data-and-state.md). Conformant: `useEnrollmentPassScreen`. Violation: logic inline in the component body. Source: decision: view model.
- [ ] **MM-05.5** Forms use react-hook-form + Zod; the payload comes from a tested pure function. Owner: [`data-and-state.md`](data-and-state.md). Conformant: `toPurchaseInput(values)`. Violation: a payload built inside `onPress`. Source: decision: forms.
- [ ] **MM-05.6** Tokens never enter the query cache or a persister, and refresh is single-flight. Owner: [`data-and-state.md`](data-and-state.md). Conformant: one in-flight refresh promise. Violation: each 401 starts its own refresh. Source: decision: session handling.
## MM-06 Errors, UI, accessibility and performance

- [ ] **MM-06.1** Every read draws loading, empty, error with retry and offline. Owner: [`errors-and-feedback.md`](errors-and-feedback.md). Conformant: four states rendered. Violation: `data?.map` with no states. Source: decision: feedback.
- [ ] **MM-06.2** Every mutation blocks double submission. Owner: [`errors-and-feedback.md`](errors-and-feedback.md). Conformant: `disabled={pending}`. Violation: a button that can be tapped twice. Source: decision: feedback.
- [ ] **MM-06.3** API messages are filtered once, with a product-language fallback. Owner: [`errors-and-feedback.md`](errors-and-feedback.md). Conformant: `toUserMessage(error)`. Violation: `Alert(error.message)` or a status-code switch in a screen. Source: decision: single filter.
- [ ] **MM-06.4** Every control exposes name, role, state and action. Owner: [`components-accessibility-and-performance.md`](components-accessibility-and-performance.md). Conformant: `accessibilityRole="button"` with a label. Violation: a pressable `<View>` with no role. Source: React Native accessibility.
- [ ] **MM-06.5** Touch targets are at least 44 pt (iOS) and 48 dp (Android). Owner: [`components-accessibility-and-performance.md`](components-accessibility-and-performance.md). Conformant: `minHeight: 48`. Violation: a 24 pt icon button. Source: Apple HIG, Android accessibility.
- [ ] **MM-06.6** Font scaling is not disabled and layouts survive large sizes. Owner: [`components-accessibility-and-performance.md`](components-accessibility-and-performance.md). Conformant: flexible layout. Violation: `allowFontScaling={false}` on content. Source: React Native accessibility.
- [ ] **MM-06.7** The scanner has a non-camera alternative and never reads the raw payload aloud. Owner: [`components-accessibility-and-performance.md`](components-accessibility-and-performance.md). Conformant: "Digitar código" and an announced result. Violation: the QR text announced by the screen reader. Source: decision: accessible scanning.
- [ ] **MM-06.8** Performance claims come from a release-build baseline on representative devices. Owner: [`components-accessibility-and-performance.md`](components-accessibility-and-performance.md). Conformant: a measured startup time. Violation: a hand-picked "60 fps" target or a debug-build timing. Source: React Native performance.
## MM-07 Security and device capabilities

- [ ] **MM-07.1** A permission is asked in the context of the action. Owner: [`device-capabilities.md`](device-capabilities.md). Conformant: the camera prompt after "Fazer check-in". Violation: the camera prompt on launch. Source: Android permissions guidance.
- [ ] **MM-07.2** Device APIs are called only through `shared/platform` adapters. Owner: [`device-capabilities.md`](device-capabilities.md). Conformant: `useCheckIn(scanner)` with an injected adapter. Violation: a `ui` calling `SecureStore` directly. Source: decision: adapters.
- [ ] **MM-07.3** Every permission state, including a return from Settings, is a journey state. Owner: [`device-capabilities.md`](device-capabilities.md). Conformant: denied shows an alternative and a Settings link. Violation: denied shows an endless re-ask. Source: decision: permission states.
- [ ] **MM-07.4** The refresh token is in secure storage and the access token in memory. Owner: [`security.md`](security.md). Conformant: SecureStore for the refresh token. Violation: a token in `AsyncStorage`. Source: OWASP MASVS STORAGE.
- [ ] **MM-07.5** No tokens, QR, personal data or chat in logs, analytics or crash reports. Owner: [`security.md`](security.md). Conformant: a redaction layer before the logger. Violation: `console.log(response)`. Source: OWASP MASVS PRIVACY.
- [ ] **MM-07.6** OAuth uses Authorization Code + PKCE in the system browser. Owner: [`security.md`](security.md). Conformant: the system browser tab with PKCE. Violation: a WebView sign-in page. Source: RFC 8252.
- [ ] **MM-07.7** QR and link input is validated as hostile; the API decides. Owner: [`device-capabilities.md`](device-capabilities.md). Conformant: length, format and version checked, then sent to the API. Violation: a QR value trusted to grant entry on the device. Source: decision: untrusted input.
- [ ] **MM-07.8** No certificate pinning without a documented threat and a tested rotation. Owner: [`security.md`](security.md). Conformant: default HTTPS validation. Violation: a pinned certificate with no backup pin. Source: Apple guidance on pinning.
- [ ] **MM-07.9** Biometrics only unlock a local key. Owner: [`security.md`](security.md). Conformant: a biometric gate for the stored key. Violation: a biometric result sent to the API as proof. Source: OWASP MASVS AUTH.
- [ ] **MM-07.10** App switcher and screenshots of protected screens are evaluated. Owner: [`security.md`](security.md). Conformant: a privacy overlay when backgrounded. Violation: a QR visible in the app switcher with no decision. Source: OWASP MASVS PLATFORM.
## MM-08 Offline

- [ ] **MM-08.1** Offline is off by default and enabled by a switch. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: a switch, default off. Violation: download on first launch. Source: decision: opt-in.
- [ ] **MM-08.2** The estimated space shows before the download. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: "~12 MB" before confirming. Violation: a silent download. Source: decision: informed opt-in.
- [ ] **MM-08.3** Only the essential package is automatic; documents need an individual choice. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: a per-document toggle. Violation: all documents downloaded with the switch. Source: decision: minimal package.
- [ ] **MM-08.4** The package is in the private area, namespaced per account and outside backup. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: `openAccountDb(accountId)`. Violation: one shared database in a backed-up folder. Source: Android Auto Backup, MASVS STORAGE.
- [ ] **MM-08.5** Chat, networking, gallery and third-party data are never persisted offline. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: the offline schema has only pass tables. Violation: a `messages` table in the offline database. Source: decision: offline scope.
- [ ] **MM-08.6** `validUntil` comes from the API and blocks content without network. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: `readPass` blocks after `validUntil`. Violation: the device computes its own expiry. Source: decision: server expiry.
- [ ] **MM-08.7** Logout and account switch erase the package, keys and private files. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: `wipeAccount` called in both flows. Violation: data left after logout. Source: decision: shared devices.
- [ ] **MM-08.8** Sync removes revoked items in one transaction. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: `withTransactionAsync` removes then saves. Violation: revocation applied only when a push arrives. Source: decision: transactional sync.
- [ ] **MM-08.9** No outbox; check-in without network fails closed. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: an explanation and no queue. Violation: a queued check-in sent later. Source: decision: offline is read-only.
- [ ] **MM-08.10** No automatic export of QR or documents to Photos or Downloads. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: files stay in the private directory. Violation: the QR saved to the gallery. Source: decision: private area.
- [ ] **MM-08.11** The UI shows what is available offline and allows manual removal. Owner: [`offline-and-storage.md`](offline-and-storage.md). Conformant: an "available offline" badge and a remove action. Violation: no way to see or remove it. Source: decision: user control.
## MM-09 Push, updates and stores

- [ ] **MM-09.1** Push is opt-in and the app works without it. Owner: [`device-capabilities.md`](device-capabilities.md). Conformant: a reminders switch. Violation: push required to use the pass. Source: decision: optional permission.
- [ ] **MM-09.2** The push payload is generic text plus an opaque id. Owner: [`device-capabilities.md`](device-capabilities.md). Conformant: `{ body: "Há uma atualização", id }`. Violation: a payload with the learner name or QR. Source: decision: lock-screen privacy.
- [ ] **MM-09.3** The push token is tied to installation and account and removed at logout. Owner: [`device-capabilities.md`](device-capabilities.md). Conformant: `removePushToken` at logout. Violation: a token left registered after logout. Source: FCM token management.
- [ ] **MM-09.4** OTA carries only JavaScript and assets compatible with the installed runtime. Owner: [`testing-and-release.md`](testing-and-release.md). Conformant: `runtimeVersion` matches the binary. Violation: an OTA that needs a new native module. Source: Expo runtime versions.
- [ ] **MM-09.5** Native code, permissions and entitlements ship as store builds. Owner: [`testing-and-release.md`](testing-and-release.md). Conformant: a new binary for a new permission. Violation: an OTA that changes a permission. Source: App Store and Play policies.
- [ ] **MM-09.6** Updates are signed, staged and have a tested rollback. Owner: [`testing-and-release.md`](testing-and-release.md). Conformant: a gradual channel with a rollback drill. Violation: an unsigned update to 100%. Source: EAS Update.
- [ ] **MM-09.7** Local database migrations are additive and rollback-safe. Owner: [`testing-and-release.md`](testing-and-release.md). Conformant: `ADD COLUMN` with a default. Violation: `DROP COLUMN` shipped by OTA. Source: decision: rollback safety.
- [ ] **MM-09.8** A forced update before the compatibility window has a recorded reason. Owner: [`contract.md`](contract.md). Conformant: a decision note with the risk. Violation: an unexplained forced update. Source: compatibility window decision.
## MM-10 Tests and workspace

- [ ] **MM-10.1** Each rule has a test at the cheapest level that proves it. Owner: [`testing-and-release.md`](testing-and-release.md). Conformant: `readPass` unit test. Violation: an E2E flow to check a date comparison. Source: React Native testing overview.
- [ ] **MM-10.2** Scanner, push, links, biometrics and protected storage are proven on real devices in release builds. Owner: [`testing-and-release.md`](testing-and-release.md). Conformant: a device report with the build version. Violation: only simulator or debug evidence. Source: decision: hardware is real.
- [ ] **MM-10.3** Critical journeys have an E2E flow. Owner: [`testing-and-release.md`](testing-and-release.md). Conformant: a Maestro flow for purchase and pass. Violation: no E2E for check-in. Source: Maestro.
- [ ] **MM-10.4** Every project carries `platform`, `scope` and `type` tags. Owner: [`workspace-and-anatomy.md`](workspace-and-anatomy.md). Conformant: a tagged `project.json`. Violation: a library with no tags. Source: Nx module boundaries.
- [ ] **MM-10.5** Web and mobile targets do not call each other and CI uses `affected`. Owner: [`testing-and-release.md`](testing-and-release.md). Conformant: `nx affected -t lint test build`. Violation: a mobile build script that runs the web build. Source: Nx affected.
- [ ] **MM-10.6** Journey evidence exists and carries no QR, private screenshot or personal data. Owner: [`testing-and-release.md`](testing-and-release.md). Conformant: a report with ids and versions. Violation: a screenshot of a real learner's pass. Source: decision: evidence hygiene.

## Example

A finding on the worked example's purchase screen if it computed a price locally:

```text
enrollments/feature-purchase/use-purchase.ts:41 violates MM-03.1 (reference/contract.md): the price is computed on the device; read it from the API response.
```

## Checklist

- every item above is observable and has one owner file;
- IDs are unique and cover MM-01 to MM-10;
- items outside mobile point to the owning skill: `../../frontend-modules/`, `../../modulos-backend/`, `../../clean-code/`.

## Cross-links

- Web ruler: `../../frontend-modules/`. Backend ruler: `../../modulos-backend/`. Code quality inside functions: `../../clean-code/`.
- Anatomy: [`workspace-and-anatomy.md`](workspace-and-anatomy.md).
