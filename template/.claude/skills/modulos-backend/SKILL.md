---
name: modulos-backend
description: Use whenever writing, changing, reviewing, splitting or refactoring NestJS + Prisma backend code — creating or changing a route, service, repository, DTO, module or schema; deciding folder layout, submodule vs sibling module, table owner, ports and adapters, operation names and error handling. Also use for backend performance and infrastructure — slow query, N+1, over-fetching, pagination, index, measuring before optimizing, Redis cache and invalidation, queue and background job (BullMQ), scheduled task, rate limiting — and when the question is "what structure should this module have", "where should this file live" or "it's slow, what do I do?".
---

# Backend modules — the canonical form

This document defines **a single arrangement** for NestJS + Prisma backend modules. It exists so that the answer to "what shape should this module have" is always the same, regardless of which repository is open.

## The rule before all others

**Never use existing code as a model for structure** — not another module of the project under analysis, nor a module from another project. "The other modules do it this way" doesn't count, "to be consistent with the rest" doesn't count, imitating the neighbor doesn't count.

The reason is practical: the code you want to refactor is precisely the code that is off the standard. Using it as a mirror freezes the problem, turns every refactoring into a discussion about "consistency", and makes the target move depending on which file was opened first. With a fixed target, divergence is a **finding**, not a precedent.

The model is this skill, and every example in it comes from a single fictional set: [`reference/worked-example.md`](reference/worked-example.md). An existing module serves one purpose only: to be **measured** against the ruler, producing the list of what differs. When touching a module that is off the standard, the **new** code is born on the standard, the neighbor's divergence becomes an item on the list, and it is only refactored with tests covering it first.

**Single exception, and it is narrow:** mechanical conventions already established in the repository are reused — formatting, import aliases (`@core/*`, `@modules/*`), import order, npm script names, the Prisma client generator. Module shape, operation names, boundaries, error handling and table ownership are not.

**Language:** identifiers, folders and files in **English**; messages that reach the user, Swagger text and comments in **pt-BR**.

**Precedence:** on structure, layers, boundaries, operation names and errors, this skill rules. Inside the function — variable name, size, comments, formatting — `clean-code` rules.

## The three layers, and the flow between them

Every domain module has three separate responsibilities, with dependency in **one** direction — `Controller → Service → Repository`. Never inverted, never skipped.

| Layer | Does | Does not do |
|---|---|---|
| **Controller** | route, `ParseIntPipe`, DTO, guard, Swagger | no business rule; does not know the repository |
| **Service** | business rule, validation the database doesn't do, orchestration; throws the right `HttpException` | does not import the database client or `Prisma.*` types |
| **Repository** | the only point authorized to touch Prisma (together with `adapters/`) | no rule, no message, no `try/catch` of ORM errors |

The boundary holds by the ruler, with or without a lint rule in the project. Where existing code breaks it, that is a finding of the measurement — not authorization to break it again.

## The physical arrangement

The three layers above are mandatory. **How they are distributed across files and folders is a decision** — and the decision adopted here is the **flat by suffix** arrangement:

```text
<module>/
├── <module>.module.ts          DI wiring — only imports, providers, controllers, exports
├── <module>.controller.ts
├── <module>.service.ts
├── <module>.repository.ts
├── <module>.tokens.ts          (when the module declares a port) one Symbol per port
├── <module>.jobs.ts            (when there is a queue or schedule) non-HTTP entry point; only delegates
├── types.ts                    (optional) internal types; a port does not live here
├── dto/                        validated input
├── ports/                      the ports the module CONSUMES, one per file
├── adapters/                   implementations the module SERVES to other modules
├── helpers/                    (optional) pure domain function reused inside the module
└── <subdomain>/                (when there is one) another complete set, same shape
```

**One controller, one service, one repository per folder.** Never two. The file prefix is the folder name.

It is **forbidden** to solve growth with `services/`, `controllers/`, `repositories/`. A folder per layer spreads one use case across three directories and groups files by what they have in common mechanically, not by what they have in common in the domain. The only by-type folders are the support ones above — they hold pieces, not use cases.

## Growth: named submodule

A second responsibility gets **a folder named after the subdomain**, containing its own complete set. The parent imports the child's module and injects its service; **the child never imports the parent**.

Maximum depth: **two levels**. When a submodule would need submodules of its own, it is promoted to a sibling module, or the new subdomain enters as its sibling inside the same parent.

**Before nesting, ask who calls whom.** If no use case of the parent calls the module and it is the one that needs data from the parent, it is not a submodule: it is a **client module**, sits next to the parent, has its own controller and receives the data through a port it declares.

Details in `reference/submodules.md`.

## Data from another module: port declared by the consumer

The module graph is **acyclic**: the **consumer** module imports the **provider** module, never the other way around. The arrow points to the most **stable**: the generic module, used by more modules, is the provider of the specific capability, never the reverse. A read that would have to go against the arrow:
- the screen only displays the data → the client composes the two routes;
- it needs to filter, sort or paginate by it → read model.

When the consumer needs data from another domain, it **declares the interface** of what it needs, and the owner **implements and registers** it:

```text
consumer/ports/<resource>.provider.ts   interface I<Resource>Provider              ← leaf
consumer/<consumer>.tokens.ts           export const <RESOURCE>_PROVIDER = Symbol(…) ← leaf
provider/adapters/<resource>.adapter.ts class <Resource>DbAdapter implements I<Resource>Provider
provider/<provider>.module.ts           providers: [{ provide: <RESOURCE>_PROVIDER, useClass: <Resource>DbAdapter }]
                                        exports: [<RESOURCE>_PROVIDER]
consumer/<consumer>.module.ts           imports: [<Provider>Module]
```

The provider knows **only the two leaves** of the consumer — the port and the token — and nothing else about it. The consumer knows only the token and the interface: never the adapter class. The port answers the consumer's question, with the minimum, without returning `null` or the table row.

Details in `reference/table-ownership.md`.

## Writes: one transaction, one owner

The transaction **never crosses a module**: each one writes the tables of a single owner, inside that owner's repository, and changes **one aggregate**. More than one aggregate of the same module only with the invariant that crosses them written in the method and documented. Between modules only three things pass:
- **question**: a read through the port;
- **whole command** to the table owner, when the owner of the rule is another. This one validates and delegates;
- **consequence** after the commit, idempotent; the one that cannot be lost goes through the **outbox**, written in the same transaction.

A request that chains transactions of different owners:
- checks **every business refusal before the first write**;
- leaves a valid state at each step;
- resumes when repeated.

A step that can be refused by a business rule becomes its own **stage**. An external, irreversible step (a charge) is the **pivot** of the saga: before it only compensable steps, with the compensation written; after it, only repeatable ones.

A use case that seems to require two owners writing together **redesigns the boundary**. The ways out: the tables go to the same aggregate, the flow is split into whole stages, or the fact on the other side becomes a consequence. Transaction context, `tx` in the port and a *unit of work* across modules are not ways out. A table that is only born together with the root stays in the parent, not in a submodule.

Details in `reference/cross-module-writes.md`.

## Table ownership

Every table has **exactly one** owner module: the one whose repository queries and persists it. Only it builds queries over it.

A module (or submodule) can own **several** tables when they form an aggregate: the root, its dependent child tables and the join tables go together, written by the owner's repository. The aggregate is **small**: only what needs to be right together and on the spot (the invariant); the rest is another aggregate, updated by consequence. A foreign key between domains is legitimate — integrity belongs to the database; **navigating** through it with `include`/`select`/`where` to read someone else's table is not.

## Operation vocabulary

`findAll` · `findOne` (detail) · `findById` (lean read, which is also the existence guard) · `create` · `update` · `delete`. An operation that is not one of these gets a name of **purpose** (`publish`, `cancel`, `reorder`, `countByCourse`), never a column-subset name.

Private ones with an intent prefix: `assert*` validates and throws, `compute*` computes purely.

A repeated request does not become two records: natural key with `@@unique` first; `Idempotency-Key` (IETF draft) only when there is no natural key and repeating is costly.

## Errors

- The **service** throws the right `HttpException` with the message of the **domain concept**, without id, field name or technical detail. Technical context goes to the log.
  - **400**: DTO format, by the `ValidationPipe`;
  - **404**: does not exist, or exists and the person must not know;
  - **409**: clashes with the current state (already enrolled);
  - **422**: valid input that the rule refuses (a course without lessons cannot be published);
  - **403**: no permission, when saying no reveals nothing.
- Absence is handled in the *look-before* pattern: the repository returns `T | null` on the read by id, and the service converts it to 404 on the next line. `null` does not circulate beyond that.
- The repository does **not** catch ORM errors. A database constraint violation (uniqueness, FK, a row that vanished) goes to the **global filter** in `core/`, which responds with **generic** status and message.
- When the sentence needs to name the concept ("Este aluno já está matriculado neste curso"), the service checks beforehand; the database constraint remains as the guarantee against the race.
- **Format:** the Nest default, `{ statusCode, message, error }`, normalized by the global filter. A backend in another language, outside this skill, uses RFC 9457 (`application/problem+json`).
- **The two layers always coexist:** the service's handling does not go away because the filter exists, and the filter does not go away because the service checks.

Details in `reference/operation-vocabulary-and-order.md`.

## Schema modeling

Model in singular `PascalCase` and table in plural `snake_case` via `@@map`, fields `camelCase`; PK `Int @id @default(autoincrement())`; every instant in `@db.Timestamptz(3)`; editable entity with `createdAt` **and** `updatedAt`; join and append-only record without `updatedAt`; natural key with `@unique`; N:N always through an **explicit join table** with composite `@@id([a, b])`; `onDelete` chosen by semantics, and `Cascade` never crosses a domain boundary.

An entity edited by a screen uses `updatedAt` as its version (optimistic control): the screen returns what it read, and a change over an old version becomes 409. A counter uses an atomic update.

Details in `reference/prisma-modeling.md`.

## Personal data and audit

- **Auditable structure:** a relevant write records who, when, what and the before and after in the **module's** audit table, insert-only, in the same transaction. What the audit or other data references is not deleted: it ends by state.
- **Reference or snapshot:** every derived column answers whether the data influences data elsewhere (live reference: the id) or only holds at the moment of creation (snapshot: the frozen value, never synchronized).
- **Classification:** `/// @pessoal` and `/// @sensivel` in the schema, with the purpose. The sensitive one is encrypted in the application (`FieldCipher`, key outside the database).
- **Retention:** period written down per table; "permanent" holds with the legal basis written down (LGPD, art. 16).
- **Output without masking:** the protection is who receives (authorization by resource) and what goes out (`select` of what the screen uses). Personal data never goes to a log, error, queue or URL.

Details in `reference/personal-data.md`.

## Performance: query, cache and queue

Only with measured pain, and in order: **measure** → subset (`select`) and **batch** through the port → **pagination** in the database → **index** confirmed in `EXPLAIN` → **read model** for a report that crosses domains → **cache** → **queue**. Skipping a step is complicating for nothing.

- **Cache** (Redis, behind the `CacheStore` interface of `core/cache`) lives in the **repository of the table owner**, which invalidates it on its own writes. Before caching, four answers: pain, key (`<module>:<id>:<subset>`), lifetime, who invalidates. No module caches another owner's data; no authenticated route is cached by URL; absence does not go to the cache.
- **Queue** (BullMQ, same Redis) takes out of the request what the user does not need to wait for. The job enters through `<module>.jobs.ts`, carries **only ids**, has a deterministic `jobId` with retention (`removeOnComplete`/`removeOnFail`), is safe to run twice and is enqueued **after** the commit. A consequence that cannot be lost goes through the module's **outbox**, read by polling; CDC only when measured polling hurts.
- **Scheduling** with more than one instance is a repeatable queue job; `@Cron` runs on every instance.
- **Rate limiting** on login, password recovery, email sending and public routes with a body; with more than one instance, the counter lives in Redis.

Details in `reference/queries.md` and `reference/cache-and-queues.md`.

## Observability

JSON log without personal data; `requestId` read from `X-Request-Id` (or generated), present in every log and carried to the job; `GET /health` with database and Redis (Terminus). Tracing and metrics (OpenTelemetry) only with measured pain.

Details in `reference/module-anatomy.md`.

## Security

The API has the last word; the front end can be bypassed.
- Global **authentication**, with a public route only by explicit mark.
- **Authorization by resource** (BOLA): "can this person touch **this** record?", in the owner's service. Listing filters in the `where`; with several organizations, every query filters by organization (RLS in the database is the registered evolution).
- **Input:** `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`, a DTO without a field that only the rule changes, and limits on text, list and number.
- **Query:** no `$queryRawUnsafe`. Client-provided sorting and filtering through a closed list.
- **Response:** no technical detail; 404 when 403 would reveal existence; output `select` without hash or token.
- **Secret and password:** secret only in the environment, with the config validated at startup (the API does not start without it); password with bcrypt/argon2; single-use token stored as a hash, with expiry.
- **Revocable session:** `sessionVersion` on the person, checked on every request; changing the password or deactivating drops the sessions. Rotating refresh with a mobile app or long session.
- **Cookie, CORS and CSRF:** `httpOnly`/`Secure`/`SameSite` cookie; CORS with a list of origins; CSRF handled if there is another origin.
- **Sensitive flow** (public sign-up, purchase, invite): protected as a flow, with a limit by the business data, human verification or confirmation, decided and documented; the throttler alone is not enough.
- **Surface protection:** throttler on sensitive routes, `helmet()`, outbound calls only to hosts on a closed list (SSRF), upload checked by content.
- **External integration:** response treated as untrusted input, validated by schema; timeout; retry only on reads; failure becomes 503 with the concept.
- **Trail:** sensitive action audited in the module's audit table; log without personal data.

Details in `reference/security.md`.

## When NOT to follow it to the letter

- **Do not create a submodule in anticipation.** A subdomain is born when it has its own trigger, routes and table — not because it "will grow".
- **A dependent child table does not get a submodule.** If it is only written through the aggregate root, it lives in the root's set.
- **A port is not for data of the same aggregate.** Between parent and submodule, direct injection solves it (respecting the direction); a port there is ceremony without gain.
- **Do not force a design pattern** where the simple solution works. A pattern without the problem it cures is accidental complexity.
- Every exception to the ruler is **documented with the reason** — in the PR, in the project docs or in a `TODO(<axis>): <reason>` in the code. A silent exception does not exist.

## Reference map

| Subject | File |
|---|---|
| The complete fictional set from which all examples come | `reference/worked-example.md` |
| The set of files, what goes in each, support folders | `reference/module-anatomy.md` |
| When to split, submodule vs client vs sibling, dependency direction, where the route lives | `reference/submodules.md` |
| Table owner, ports and adapters, what crosses a boundary | `reference/table-ownership.md` |
| A write involving more than one module, transaction, stages, consequence, graph direction | `reference/cross-module-writes.md` |
| Authentication, authorization by resource, input, secret, token, CORS, CSRF, rate limit, SSRF, upload | `reference/security.md` |
| Auditable structure, reference or snapshot, classification, encryption of the sensitive, retention | `reference/personal-data.md` |
| Operation names, look-before, errors, DTO, order, tests | `reference/operation-vocabulary-and-order.md` |
| Prisma schema conventions | `reference/prisma-modeling.md` |
| Measuring, subset, batch, pagination, index, read model | `reference/queries.md` |
| Redis cache, invalidation, queue, scheduling, rate limiting | `reference/cache-and-queues.md` |

## Provenance

Each decision, the source it comes from and, when the skill departs from the source, why.

**Structure**
- Three layers, `Controller → Service → Repository`: Fowler, *Patterns of Enterprise Application Architecture* (*Service Layer*, *Repository*); Evans, *Domain-Driven Design* (*Repository*). **Difference:** the Prisma recipe in the NestJS documentation injects the client directly into the service. The skill keeps the repository so that Prisma has a single place, the service is tested without a database, and cache and transaction live with the owner.
- Flat by suffix, one of each per folder: it is the shape that `nest g resource` generates; grouping by domain, not by layer, comes from Martin, *Screaming Architecture*, and from *package by feature*. **Difference:** the generator creates `entities/`; the skill does not, because the type comes from Prisma and a copy of it would have two owners.
- Acyclic graph and arrow toward the most stable: Martin, *Clean Architecture*, ch. 14 (*Acyclic Dependencies Principle*, *Stable Dependencies Principle*).
- Port declared by the consumer: Cockburn, *Hexagonal Architecture*; Martin, *Dependency Inversion Principle* (the client owns the interface); Fowler, *Separated Interface*; the token by `Symbol` is the NestJS *custom provider*. **Difference:** in classic hexagonal the port is for infrastructure; the skill also uses it between modules, so that each consumer receives only what it asks. The alternative evaluated, a contract published by the provider (modular monolith, *named interfaces*), was not adopted.
- **Own decision:** maximum depth of two levels, to force promotion to a sibling module before deep coupling.

**Data and writes**
- Table with a single owner: Richardson, *Database per service* and the *Shared database* anti-pattern, applied to a modular monolith. **Difference:** the FK between domains is allowed (the database guarantees integrity), and only navigating through it is forbidden; in a monolith, integrity is worth more than future extraction.
- Small aggregate, reference to another aggregate only by identity, one transaction per aggregate and eventual consistency outside it: Vernon, *Effective Aggregate Design* (2011) and *Implementing Domain-Driven Design*, ch. 10, whose "Reasons to break the rules" section is the exception with a written invariant.
- Transaction that does not cross a module: the same Vernon rule, plus Helland, *Life beyond Distributed Transactions* (2007).
- Order compensable → pivot → repeatable: Garcia-Molina and Salem, *Sagas* (1987); Richardson, *Saga*.
- Consequence after the commit, idempotent, and outbox in the same transaction: Richardson, *Transactional outbox* and *Polling publisher*; Helland, *Idempotence Is Not a Medical Condition* (2012). CDC as the next step is the other form of reading that the same pattern describes.
- Read against the arrow: Fowler and Greg Young, *CQRS* (read model); Richardson, *API Composition* (composition on the client).

**Vocabulary and errors**
- `findAll`, `findOne`, `create`, `update`: the names `nest g resource` generates. **Difference:** the generator uses `remove`; the skill uses `delete`, which is the HTTP verb and the name of the Prisma method.
- Look-before: the LBYL style (the opposite of EAFP in the Python glossary) and *Clean Code*, ch. 7, on `null`. **Difference:** Prisma offers `findUniqueOrThrow`; the skill prefers the `null` converted on the spot, because only the service knows the sentence of the concept. The global filter remains as a safety net.
- Status: RFC 9110 (409, 422; 404 in place of 403 is in §15.5.4). Message without technical detail: OWASP, *Error Handling Cheat Sheet*. **Difference:** the IETF standard for an error body is RFC 9457; the skill keeps the Nest format, which the ecosystem and the front end already read, and reserves RFC 9457 for a backend that is not Nest.
- Name that reveals intent and vertical order: *Clean Code*, ch. 2 and ch. 5. **Own decision:** the `assert*` and `compute*` prefixes.
- Repeated request: IETF draft *The Idempotency-Key HTTP Header Field* (not yet an RFC); the header was born in payment API practice. **Own decision:** only where a natural key is missing, because `@@unique` solves it for free.

**Schema**
- Names, `@@map`, explicit join and referential actions: Prisma documentation (*Naming conventions*, *Many-to-many relations*, *Referential actions*). **Difference:** Prisma offers implicit N:N; the skill requires the explicit one, which accepts its own columns and has a domain name.
- Instant with time zone: PostgreSQL Wiki, *Don't Do This*. **Own decision:** precision 3, that of the JS `Date`; with 6, the re-read value comes back truncated and the comparison fails.
- Compatible change: expand → migrate → contract (Prisma documentation; Fowler and Danilo Sato, *ParallelChange*).
- Concurrent editing: optimistic control (Prisma documentation, *Transactions*, "optimistic concurrency control"). **Difference:** the documentation uses a `version` column; the skill uses the `updatedAt` that already exists, which only works with precision 3.

**Performance, cache and queue**
- Measure first: Knuth (1974). Index: Winand, *Use The Index, Luke*. Subset, N+1, pagination and short transaction (the 5 s limit): Prisma documentation.
- Cache at the owner, which invalidates: *Cache-Aside* (Microsoft Azure Architecture Center). Authenticated route kept out of the cache by URL: the NestJS `CacheInterceptor` caches `GET` by URL.
- Job with ids: Sidekiq, *Best Practices*. Deterministic `jobId` and retention: BullMQ documentation (*Job IDs*, *Idempotent jobs*). `@Cron` per instance: NestJS and BullMQ documentation (*Repeatable jobs*).
- **Own decision:** the ladder in fixed order (measure → subset and batch → pagination → index → read model → cache → queue), so that no step is skipped.

**Security**
- OWASP API Security Top 10 (2023): BOLA (API1), authentication (API2), property and *mass assignment* (API3), unrestricted consumption (API4), sensitive flow (API6), SSRF (API7), configuration (API8). OWASP cheat sheets: *Password Storage*, *Forgot Password*, *Logging*, *File Upload*. NestJS documentation: *Validation*, *Authentication*, *Rate limiting*, *Helmet*, *CORS*, *CSRF*. Prisma: injection warning in *Raw queries*. Secret in the environment: *The Twelve-Factor App*, III.
- Isolation by organization: application filter, with RLS as a registered safety net (AWS and Atlas guides on RLS with Prisma).
- Revocable session: OWASP, *Session Management Cheat Sheet*; OWASP API2:2023. **Own decision:** `sessionVersion` as the minimum, because it revokes without storing the session on the server.
- Config validated at startup: NestJS documentation, *Configuration* (environment validation).
- External integration: OWASP API10:2023, *Unsafe Consumption of APIs*.

**Personal data and audit**
- LGPD (Law 13.709/2018): security by design (art. 46, § 2), necessity (art. 6, III), retention at the end of processing (art. 16), sensitive data (art. 5, II). gov.br guide on privacy by design. **Own decision:** do not delete or mask by default. Permanent retention rests on the written legal basis, protecting the output is delivering only to who can and will use it, and audit is worth more than deletion. Reference or snapshot is Vernon's distinction between reference by identity and copied value, applied to every column.

**Observability**
- NestJS documentation: *Health checks (Terminus)*, *Logger*. OpenTelemetry as the next step. `X-Request-Id` is a market convention, not a standard.

**Method**
- **Own decision:** no existing code as a model, and a single fictional worked example. The code to refactor is precisely what is off the standard, and a real module carries accidents and changes over time.
- **Own decision:** the flat-by-suffix arrangement as **the** arrangement. Projects that accept two arrangements (layers in folders and flat) make the structure vary from module to module; the skill closes that opening, for a new project and as a refactoring target.

## Cross-links (do not duplicate)

- **One reason to change per class** — the why of three layers: `../clean-code/reference/classes.md`.
- **A function does one thing, at one level of abstraction:** `../clean-code/reference/funcoes.md`.
- **Encapsulate what comes from outside** is the principle of ports/adapters: `../clean-code/reference/fronteiras.md`.
- **Exception instead of error code; where `null` may appear:** `../clean-code/reference/tratamento-erros.md`.
- **Design patterns** (Adapter, Facade, Strategy…) and when not to use them: `../clean-code/reference/padroes-de-projeto.md`.
- **Move code only with tests covering it first:** `../clean-code/reference/refatoracao.md`.
