# Analysis checklist — by axis, with the piece that sets the bar

Use the axes the diff touches. Each item that fails becomes a point with a priority (`../SKILL.md`, section 5) and cites the piece that defines the rule.

**This is an index, not the bar.** For each axis touched, open the cited piece and go through its checklist (section 4), item by item. The piece has more than the summary here, and what it asks to avoid is a finding even without a bug.

## Structure and layers (backend) — `backend-modules`

- [ ] One controller, one service and one repository per folder; growth became a named submodule, with no `services/`, `controllers/` or `repositories/`? → `module-anatomy.md`, `submodules.md`
- [ ] Controller without rules; service without the database client and without `Prisma.*` types; only the repository and `adapters/` touch Prisma? → `module-anatomy.md`
- [ ] Each table queried only by its owner's repository; data of another module through a port declared by the consumer, with no `include` crossing? → `table-ownership.md`
- [ ] The child does not import the parent; no `forwardRef`; a crossing flow is coordinated by the parent, with the data passed as an argument? → `submodules.md`
- [ ] Operation names from the vocabulary (`findAll`, `findOne`, `findById`, `create`, `update`, `delete`) or from the purpose; private ones `assert*`/`compute*`? → `operation-vocabulary-and-order.md`
- [ ] Queues and schedules come in through `<module>.jobs.ts`, which only delegates? → `cache-and-queues.md`
- [ ] JSON logs with `requestId` (carried to the job too) and `GET /health` covering database and Redis? → `module-anatomy.md`

## Cross-module writes (backend) — `backend-modules`

- [ ] Each transaction writes one owner's tables only; no `tx`, ORM type or transaction context in a service, port or adapter? → `cross-module-writes.md`
- [ ] A small aggregate (only the invariant); a transaction with more than one aggregate has the invariant written in the method and in the spec? → `table-ownership.md`, `cross-module-writes.md`
- [ ] A request that chains owners checks every business refusal before the first write, leaves a valid state at each step and resumes when repeated? → `cross-module-writes.md`
- [ ] A step that can be refused by a business rule became its own stage? → `cross-module-writes.md`
- [ ] An irreversible external step is the pivot: compensable ones with the compensation written before, only retryable ones after? → `cross-module-writes.md`
- [ ] The consequence (e-mail, notice, link, invite) comes after the commit and is idempotent; one that cannot be lost goes through the outbox in the same transaction, not through a queue called afterwards? → `cross-module-writes.md`, `cache-and-queues.md`
- [ ] The graph points to the most stable module; a read against the arrow is done by composition in the client or a declared read model? → `cross-module-writes.md`, `table-ownership.md`
- [ ] An entity edited on screen writes only if the `updatedAt` read has not changed (409 if it has); a counter by atomic update? → `prisma-modeling.md`

## Errors and `null` — `backend-modules` + `clean-code`

- [ ] A repeated request does not duplicate: a natural key with `@@unique`, or `Idempotency-Key` where there is no natural key and repeating costs? → `operation-vocabulary-and-order.md`
- [ ] The service throws the right `HttpException` (404/409/422/403); the repository does not catch ORM errors? → `operation-vocabulary-and-order.md`
- [ ] `null` only as the return of a repository read, turned into an exception on the next line? → `error-handling.md`
- [ ] The message is in the product language, names the domain concept, with no id, field name, constraint or ORM detail; technical context goes to the log? → `error-handling.md`
- [ ] No empty `catch`; what cannot be handled is rethrown? → `error-handling.md`

## Schema and migration — `backend-modules`

- [ ] `@@map` in plural `snake_case`, instants in `Timestamptz`, `createdAt`/`updatedAt` on editable entities? → `prisma-modeling.md`
- [ ] Uniqueness and integrity in the database; `onDelete` chosen by meaning, `Cascade` never crossing a domain? → `prisma-modeling.md`
- [ ] The migration does one thing, with reviewed SQL (no unexpected `DROP`), forward compatible when the deploy is not atomic? → `prisma-modeling.md`

## Queries and performance — `backend-modules`

- [ ] `select` with the subset used; no query inside a loop; other owners' data in batch? → `queries.md`
- [ ] Listing paginated in the database, deterministic `orderBy`, a `pageSize` ceiling, `total` with the same filters? → `queries.md`
- [ ] No external call inside `$transaction`? → `queries.md`
- [ ] Cache only with measured pain, in the owner's repository, with key, TTL and invalidation; no authenticated route cached by URL? → `cache-and-queues.md`
- [ ] Job with an ids-only payload, a deterministic `jobId` with retention (`removeOnComplete`/`removeOnFail`), safe to run twice, queued after the commit? → `cache-and-queues.md`

## Code — `clean-code`

- [ ] Names reveal intention, in English, one word per concept; user-facing messages in the product language, comments in the team's language? → `names.md`
- [ ] A function does one thing, at one level of abstraction; no boolean flag; no hidden side effect? → `functions.md`
- [ ] Comments only for the why, true to the code; TODO in the `TODO(<axis>): …` format? → `comments.md`
- [ ] Third party wrapped behind an interface of ours; the third party's type does not cross a public signature? → `boundaries.md`
- [ ] A design pattern only with a present problem; was the simple alternative compared? → `design-patterns.md`
- [ ] A new dependency with a written reason (platform, framework and what is installed did not solve it); a layer or abstraction with a present problem? → `complexity-and-dependencies.md`
- [ ] Was there a deletion-first pass: unused package/file/script/check/adapter removed; one implementation per concern; replacement removed the old path? → `complexity-and-dependencies.md`
- [ ] Does every retained script/check run in the team's existing routine, with a caller and owner; does every layer/generated artifact have a current consumer and owned policy? → `complexity-and-dependencies.md`
- [ ] Structure change separated from behaviour change, with a test pinning the behaviour first? → `refactoring.md`

## Tests — `clean-code` + `backend-modules`

- [ ] A new or changed rule has a test; the service spec covers each exception; the controller spec only the delegation? → `operation-vocabulary-and-order.md`
- [ ] Do the tests cited in the commit or the PR exist in the diff?
- [ ] A readable test, one concept per `it`, no real clock or network? → `clean-tests.md`
- [ ] Permission and guard per route covered in the contract test or end to end?

## Personal data and audit — `backend-modules`

- [ ] A relevant write records the trail in the module's audit table, in the same transaction; what is referenced ends by state, without `DELETE`? → `personal-data.md`
- [ ] A derived column decided as a live reference (id) or a snapshot (frozen value, never synchronised)? → `personal-data.md`
- [ ] A personal field with `@pessoal`/`@sensivel` and a purpose; sensitive ones encrypted by the `FieldCipher`; retention and legal basis in the spec? → `personal-data.md`

## Security (backend) — `backend-modules`

- [ ] With several organisations, every query filters by organisation, tested with two? → `security.md`
- [ ] Changing the password or deactivating the person drops their sessions (`sessionVersion`)? → `security.md`
- [ ] External integration: timeout, response validated by schema, retry only on reads, failure translated into 503? → `security.md`
- [ ] Authentication is global, a public route only by an explicit mark? → `security.md`
- [ ] Every route with an id checks that **that** resource belongs to the person (BOLA), in the owner's service; someone else's data treated as non-existent (404), tested with two accounts? → `security.md`
- [ ] `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`; no DTO field that only a rule changes; limits on text, lists and numbers? → `security.md`
- [ ] No `$queryRawUnsafe`; client sorting and filtering by a closed list? → `security.md`
- [ ] Output `select` without hash, token or internal field; errors without technical detail; "forgot password" answers the same? → `security.md`
- [ ] Secrets only in the environment, with the config validated at startup; no secret, token or personal data in code, log, queue payload or message? → `security.md`
- [ ] Password with bcrypt/argon2; a single-use token stored as a hash, with expiry and invalidation? → `security.md`
- [ ] `httpOnly`/`Secure`/`SameSite` cookie; CORS with a list of origins; CSRF handled if there is another origin? → `security.md`
- [ ] Throttler on sensitive routes; `helmet()`; outbound calls only to hosts on a closed list (SSRF); uploads checked by content? → `security.md`
- [ ] A sensitive flow (public sign-up, purchase, invite) protected as a flow, beyond the throttler? → `security.md`
- [ ] Authenticated responses sent with `no-store`; sensitive actions audited?

## Structure and data (front) — `frontend-modules`

- [ ] Every file in `src/<scope>/<type>/` (`feature-*`, `ui`, `data-access`, `util`), in `src/shared/<type>/` or in `src/app/` (shell); a whole journey in one `feature-*`, even with several routes; no barrels? → `module-anatomy.md`
- [ ] A `feature` never imports another `feature`; `ui` does not import `data-access`; `data-access` only from its own scope and `shared`; `shared` imports no scope; no cycle; rules in the lint as `error`? → `boundaries.md`
- [ ] Composition of two resources in a `feature`, joining only for display; a reused block moved down to `ui` + `data-access`? → `boundaries.md`
- [ ] API types and client generated from OpenAPI, imported only by `data-access`; CI blocks a contract break? → `contract.md`
- [ ] Permission and action state (`canX`, step) read from the API, never deduced from other fields? → `frontend-modules` (SKILL.md, "The frontend follows the backend")
- [ ] A page starts as a Server Component, `"use client"` only on the interactive leaf; server data on the client only through TanStack Query, with a key factory; invalidation in the mutation hook? → `data-and-state.md`
- [ ] No server data copied into `useState` or a global store; a global store only for interface state? → `data-and-state.md`

## URL (front and contract) — `frontend-modules`

- [ ] Path for identity, searchParams only for filter, search, sort, page and tab, read through a schema with defaults? → `urls-and-routes.md`
- [ ] No sensitive data, transient state, derived state or **list of ids** in the screen URL? → `urls-and-routes.md`
- [ ] No list of ids in the query string of an API call (`?ids=1,2,3`); another owner's label through its own route, an options route (bounded catalogue) or a batch in the body? → `urls-and-routes.md`

## Security (front) — `frontend-modules`

- [ ] Token only in an `httpOnly` cookie, never in storage or URL; no secret in `NEXT_PUBLIC_*`; server modules with `server-only`? → `security.md`
- [ ] Permission read from the session, never decided in the front; a protected screen checks the session on the server? → `security.md`
- [ ] `href` and redirects coming from a parameter are validated; external links with `rel="noopener noreferrer"`? → `security.md`
- [ ] CSP and headers in one place; `npm audit` with no open high finding? → `security.md`

## Front (Next/React)

- [ ] The front follows the backend: no business rule recreated on screen; a gap in a route becomes a request to the backend? → `frontend-modules` (SKILL.md)
- [ ] States covered: empty, loading, error with retry, no permission, expired session; a failed load does not become an empty list? → `flow-walkthrough`
- [ ] Whoever may not see the data sees "page not found"? → `flow-walkthrough`
- [ ] An effect that depends on a ref lists everything that decides whether the ref exists; nothing created outside React without being recreated on remount?
- [ ] A heavy or client-only library loaded with dynamic `import()`, with loading, error and fallback?
- [ ] `dangerouslySetInnerHTML` only with a known source and sanitised content, in a single component? → `frontend-modules/security.md`
- [ ] API error messages filtered in one helper only; three states per read; mutations without double submit? → `frontend-modules/errors-and-feedback.md`
- [ ] A component that does one thing, styled by variants and tokens, reachable by keyboard? → `frontend-modules/components.md`
- [ ] 390 px with no horizontal scroll, touch targets ≥ 40 px, label tied to its field? → `flow-walkthrough`

## Mobile (React Native + Expo) — `mobile-modules`

Go through the whole `review-checklist.md` (`MM-01` to `MM-10`); the items below index the ones that slip through most.

- [ ] Every file in `src/<scope>/<type>/` or `src/shared/<type>/`; a route in `src/app/` only reads the parameter and mounts the `feature`? → `module-anatomy.md` (MM-01)
- [ ] A `feature` does not import a `feature`; `ui` does not import `data-access`, `feature` or `platform`; `data-access` only from its own scope and `shared`; a `shared/platform` driver with no domain and no HTTP client; rules in the lint as `error`? → `boundaries.md` (MM-02, MM-10.4)
- [ ] Types generated from OpenAPI and imported only by the data layer; permission and state read from the API; an unknown enum has a fallback branch; a rejected version leads to the update screen? → `contract.md` (MM-03)
- [ ] Route parameters, links, push payloads and codes read by the camera validated by schema and against the allow list, with the API authorizing again? → `navigation-and-deep-links.md` (MM-04, MM-07.7)
- [ ] Server data only through TanStack Query, with a key factory at the owner; single-flight refresh; token out of the cache? → `data-and-state.md` (MM-05)
- [ ] No token in storage that JavaScript persists or reads back (AsyncStorage, file, cache, log): refresh in Keychain/Keystore, access only in memory; external sign-in with PKCE in the system browser; nothing sensitive in logs, analytics or crash reports? → `security.md` (MM-07)
- [ ] Offline only with a decision in the spec: private area, space per account, out of backups, expiry issued by the API, wiped at logout, sync in one transaction, offline writes only with their own design? → `offline-and-storage.md` (MM-08)
- [ ] Permission asked in the context of the action and every state handled in the journey; push optional, with a generic payload, token removed at logout? → `device-capabilities.md` (MM-07, MM-09)
- [ ] Four states per read (loading, empty, error with retry, offline); mutations without double submit; controls with name, role and state; targets of 44 pt and 48 dp? → `errors-and-feedback.md`, `components-accessibility-and-performance.md` (MM-06)
- [ ] A native change goes through the store; OTA only with JavaScript compatible with the `runtimeVersion`; local migrations additive? → `testing-and-release.md` (MM-09)

## Contract between backend and clients (web and mobile)

- [ ] A change in a route a client uses is compatible (only adds) or comes with the client PR that follows it?
- [ ] An unavoidable break follows expand → migrate → contract, without taking down whoever already consumes it?

## Typing

- [ ] No `as` to silence the compiler where a linked type would solve it; `satisfies` on configuration constants?
- [ ] No new `any`; when unavoidable, commented with the why?

## Environment and history

- [ ] Is a new environment variable in `.env.example`?
- [ ] Does it work outside the author's environment (CI, deploy), not only locally?
- [ ] Before suggesting removing an abstraction, does the file's `git log` explain why it appeared?

## Pieces cited

- `backend-modules`: `../../backend-modules/reference/` — `module-anatomy.md`, `submodules.md`, `table-ownership.md`, `cross-module-writes.md`, `personal-data.md`, `operation-vocabulary-and-order.md`, `prisma-modeling.md`, `queries.md`, `cache-and-queues.md`, `security.md`, `worked-example.md`.
- `frontend-modules`: `../../frontend-modules/reference/` — `module-anatomy.md`, `boundaries.md`, `contract.md`, `data-and-state.md`, `urls-and-routes.md`, `errors-and-feedback.md`, `components.md`, `security.md`, `worked-example.md`.
- `mobile-modules`: `../../mobile-modules/reference/` — `module-anatomy.md`, `boundaries.md`, `contract.md`, `navigation-and-deep-links.md`, `data-and-state.md`, `offline-and-storage.md`, `device-capabilities.md`, `errors-and-feedback.md`, `components-accessibility-and-performance.md`, `security.md`, `testing-and-release.md`, `review-checklist.md`, `worked-example.md`.
- `clean-code`: `../../clean-code/reference/` — `names.md`, `functions.md`, `comments.md`, `error-handling.md`, `boundaries.md`, `clean-tests.md`, `design-patterns.md`, `complexity-and-dependencies.md`, `refactoring.md`.
- `flow-walkthrough`: `../../flow-walkthrough/SKILL.md` and `../../flow-walkthrough/reference/points.md`.
