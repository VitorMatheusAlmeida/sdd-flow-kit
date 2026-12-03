# Backend security — the API has the last word

## 1. Principle

The API is the only place where the rule is guaranteed: the front end can be bypassed by anyone with a browser open. Every route:
- **authenticates** by default (public only by explicit mark);
- **authorizes by resource**, not just by role: "can this person touch **this** course?";
- **accepts only what the DTO declares**;
- **responds without revealing** what was not asked.

Secrets live in the environment, passwords and tokens live as hashes, and all expensive or sensitive work has a rate limit.

## 2. Why

Broken access control is the first risk of the OWASP Top 10 (2025). In API form, it is BOLA (*Broken Object Level Authorization*), the first of the OWASP API Security Top 10: the route checks the role, but does not check that the object of the id belongs to that person. Swapping `/courses/41` for `/courses/42` is the cheapest attack there is.

A body accepted without a closed list becomes *mass assignment*: the client sends `isPublished: true` on a field nobody exposed. An error with database detail hands the schema to whoever is looking. And a login route without a limit is an invitation to trial and error.

## 3. Example

All snippets are from the [worked example](./worked-example.md).

### Authenticated by default, public by mark

The authentication guard is **global**. A public route carries `@Public()`, and the list of public ones is read with a `grep`. Forgetting the decorator closes the route, never opens it.

### Authorization by resource, in the service, with the owner

```ts
// courses/courses.service.ts
async update(id: number, changes: UpdateCourseDto, caller: RequestUser) {
  const course = await this.findById(id);
  this.assertCanManage(course, caller); // role AND link to this course
  return this.repository.update(id, changes);
}

private assertCanManage(course: { authorId: number }, caller: RequestUser) {
  if (caller.role !== 'ADMIN' && course.authorId !== caller.id) {
    throw new NotFoundException('Curso não encontrado'); // does not reveal that the course exists
  }
}
```

The rule of who can is the **resource owner's**. Another module asks through the port (`canManage(courseId, userId)`), and never redoes the calculation. Listing filters in the repository's `where` by what the person can see; it does not bring everything to filter afterwards.

A product with several organizations filters by organization in the `where` of **every** repository query, and the test runs with two organizations. Postgres row-level security (RLS) as a safety net behind that filter is the registered evolution for sensitive multi-organization data: it requires one transaction per query with `set_config` and a database role without owner privilege, and only enters with that need.

### Only what the DTO declares gets in

```ts
// main.ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
```

The update DTO lists the editable fields, and a field that only the rule changes (`isPublished`, `authorId`) is not in it. The repository receives its own type (`CourseChanges`), never the request body. Every text has `@MaxLength`, every list `@ArrayMaxSize`, every number a limit. Pagination has a ceiling (`queries.md`).

### Query without injection

Prisma parametrizes. `$queryRaw` only with a *tagged template* (`` $queryRaw`… ${value}` ``), never `$queryRawUnsafe` with assembled text. Sorting and filtering coming from the client go through a closed list (`enum` in the DTO), and never become a column name directly.

### Response that does not reveal

- Error with the message of the concept, without column name, constraint or stack (`operation-vocabulary-and-order.md`, global filter).
- A resource the person cannot see responds **404**, not 403, when 403 would confirm that it exists.
- "Forgot password" responds the same, whether or not the account exists.
- The output `select` never includes password hash, token or internal field: the subset is a constant with `satisfies`, reviewed as a contract.

### Secret, password and token

- Secret only in the environment (`.env` outside git), read by a typed config in `core/` and **validated at startup**: if a variable is missing or the value is invalid, the API does not start and says which. The log never prints a secret or token.
- Password with bcrypt (or argon2), configured cost. Single-use token (invite, link, reset): random 32 bytes, stored as a **hash** (SHA-256), with expiry and invalidated on use or reissue.
- JWT with a strong secret, short lifetime and purpose in the payload (session × reset); the reset one dies when the password is changed.
- **Revocable session:** the person has `sessionVersion`, which goes in the token and is checked on every request (lean read, cacheable at the owner). Changing the password, signing out of all devices or deactivating the person adds 1, and every old token is refused immediately. A rotating *refresh token*, stored as a hash and invalidated as a family when reused, comes in when there is a mobile app or a long session. A second factor on an act of authority is a decision to be made and documented.

### Cookie session

Cookie `httpOnly`, `Secure`, `SameSite=Lax` (or `Strict`). If the API accepts another origin with credentials, CORS lists the origins (never `*` with credentials) and the mutation checks the `Origin` or an anti-CSRF token.

### Rate limiting and headers

Global `@nestjs/throttler`, stricter on login, "forgot password", email sending and public routes with a body; with more than one instance, the counter lives in Redis (`cache-and-queues.md`). `helmet()` in `main.ts`.

### Sensitive business flow

Rate limiting counts requests per IP or per account; it does not see a hundred fake sign-ups coming from a hundred IPs. A flow that is worth money or opens access (public sign-up, purchase, invite, redemption) is protected **as a flow** (OWASP API6:2023, *Unrestricted Access to Sensitive Business Flows*), with measures decided and documented:
- limit **per flow** and by the business data (per document, per email, per course), not just per IP;
- human verification on a public route that creates something;
- email confirmation before the request counts;
- manual review when the volume departs from the pattern.

### Outbound call and file

- An outbound URL built with client data is **SSRF**: the API calls only hosts from a closed list, with a timeout.
- Upload: type checked by content (not just by extension), maximum size, server-generated name and storage outside the public folder. A sensitive download only through an authenticated route that checks the resource.

### External integration

The response of an external service is **untrusted input**, like a request body (OWASP API10:2023, *Unsafe Consumption of APIs*). The service client:
- lives in `core/integrations/<service>/` and implements the port the consuming module declared, like the `Mailer`;
- calls with a **timeout**, and never inside a transaction;
- **validates the format** of the response by schema before using it; a response outside the format is an integration failure;
- retries only a **read** or idempotent operation, with increasing wait; the rest fails on the first and, if needed, goes to the queue;
- translates the failure to the concept: `ServiceUnavailableException` (503) "A consulta a <serviço> está indisponível; tente mais tarde", with the technical detail only in the log.

*Circuit breaker* (stop calling after N failures in a row) only enters with measured volume.

### Audit and personal data

A sensitive action (decision, password change, change of bank account) records who, when and what in an insert-only record, the module's audit table (`personal-data.md`). The log does not carry CPF, account or a third party's email; if it needs to correlate, it uses the id.

### Dependency

`npm audit` in CI, with no open high vulnerability; a new package only with need (`clean-code`, complexity and dependencies).

## 4. Checklist

- [ ] Is the authentication guard global, and does every public route have an explicit mark?
- [ ] Does every route with an id check that **that** resource belongs to the person (BOLA), in the owner's service?
- [ ] Does listing filter in the `where` by what the person can see?
- [ ] With several organizations, does every query filter by organization, tested with two?
- [ ] `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`, and the update DTO without a field that only the rule changes?
- [ ] Text, list and number with a limit in the DTO; pagination with a ceiling?
- [ ] No `$queryRawUnsafe`, and client sorting/filtering through a closed list?
- [ ] Error without technical detail; 404 when 403 would reveal existence; "forgot password" with the same response?
- [ ] No output `select` with hash, token or internal field?
- [ ] Does changing the password or deactivating the person drop their sessions (`sessionVersion`)?
- [ ] Secret only in the environment, with the config validated at startup; log without secret, token or personal data?
- [ ] Password with bcrypt/argon2; single-use token stored as a hash, with expiry and invalidation?
- [ ] `httpOnly`/`Secure`/`SameSite` cookie; CORS with a list of origins; CSRF handled if there is another origin?
- [ ] Global throttler, stricter on sensitive routes; `helmet()` on?
- [ ] Outbound call only to hosts on a closed list (SSRF), inside an adapter?
- [ ] Upload with type by content, maximum size, server-generated name and outside the public folder?
- [ ] Sensitive action audited in an insert-only record?
- [ ] `npm audit` with no open high vulnerability?
- [ ] Does the sensitive flow (public sign-up, purchase, invite) have flow protection decided and documented, beyond rate limiting?
- [ ] External integration in `core/integrations/`, with a timeout, response validated by schema, retry only on reads and failure translated to 503 with the concept?

## 5. Cross-links

- Error with the message of the concept, global filter: `operation-vocabulary-and-order.md`.
- Rate limiting with Redis: `cache-and-queues.md`.
- `select` subset as a contract: `module-anatomy.md`.
- The front-end side (token outside JavaScript, XSS, redirect): `../../frontend-modules/reference/security.md`.
