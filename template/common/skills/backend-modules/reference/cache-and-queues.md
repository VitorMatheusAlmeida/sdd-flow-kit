# Cache and queues — Redis with an owner, a key, a TTL and invalidation

## 1. Principle

Redis comes in for three jobs, all after measuring: **cache** (not running the query), **queue** (taking slow work out of the request) and **counter across instances** (rate limiting). Each has an owner and a rule: the cache lives in the **repository of the table's owner**, which invalidates it in its own writes; the job enters through `<module>.jobs.ts` with a **payload of ids only**; and the infrastructure stays in `core/`, behind an interface of our own.

## 2. Why

Each of these resources charges a price that the direct query does not:

- **Cache** adds a second source of truth. The hard part is never writing — it is knowing **when the key went stale**. A cache without a designed invalidation becomes wrong data on screen, intermittent and hard to reproduce.
- **Queue** trades an error that shows up right away for one that shows up later, in a worker. Without retries, idempotency and failure records, the work disappears silently.
- **An in-memory counter** is valid per instance: with two instances, the attempt limit doubles without anyone noticing.

The single-owner rule is what makes the cache manageable: if only one module writes to the table, only it needs to know how to invalidate — and it does, because it is the one that writes.

## 3. Example

All the good snippets are from the [worked example](./worked-example.md).

### Before caching: four answers

| Question | In the worked example |
|---|---|
| **What pain?** (measured number) | `findById` of a course on every publication and every enrollment |
| **What key?** `<module>:<id>:<slice>` | `courses:12:summary` |
| **What TTL?** (the acceptable delay if invalidation fails) | 10 min, with ±10% variation |
| **Who invalidates, and when?** | `CoursesRepository.update`, in the same operation that writes |

Without the four answers, there is no cache.

### The cache lives in the owner's repository

```ts
// courses.repository.ts
const COURSE_CACHE_TTL_MS = 10 * 60 * 1000;
const courseCacheKey = (id: number) => `courses:${id}:summary`;

async findById(id: number) {
  return this.cache.getOrLoad(courseCacheKey(id), COURSE_CACHE_TTL_MS, () =>
    this.db.course.findUnique({ where: { id }, select: COURSE_SUMMARY }),
  );
}

async update(id: number, changes: CourseChanges) {
  const course = await this.db.course.update({ where: { id }, data: changes, select: COURSE_SUMMARY });
  await this.cache.invalidate(courseCacheKey(id));
  return course;
}
```

- The service does not know there is a cache; the repository's contract does not change (`T | null`).
- The adapter that serves the `enrollments` port uses the same `findById` — the consumer gets the cache without knowing about it.
- Every repository write that changes the cached slice invalidates the key. A new write without invalidation is a bug, and the checklist exists to catch that.

**Bad** — the consumer caches another owner's data:

```ts
// enrollments.service.ts — who invalidates when the course is unpublished?
const isOpen = await this.cache.getOrLoad(`courses:${courseId}:open`, TTL, () =>
  this.courseCatalog.isOpenForEnrollment(courseId),
);
```

`enrollments` does not write to `courses` and will never know when the course changed: this cache is only right by luck. Whoever wants to cache another module's data asks the owner, who puts it behind the port.

### What `CacheStore` guarantees

The interface is ours (`core/cache/cache-store.ts`); `@nestjs/cache-manager` with `@keyv/redis` is a detail behind it. The worked example's implementation handles three traps:

| Trap | Defense |
|---|---|
| **Stampede**: the hot key expires and N requests hit the database together | *single-flight*: the same missing key has a single load per instance; with several instances, a lock in Redis (`SET … NX`) |
| **Block expiry**: keys written together expire together | TTL with ±10% variation |
| **Cached absence**: a record created later stays "nonexistent" until the key expires | `null`/`undefined` are not written |

A badly done `cache-manager` configuration falls back **silently** to local memory. When you turn Redis on, confirm that the keys show up in it.

### What is not cached

- **The whole response of an authenticated route** with `CacheInterceptor`: the default key is the URL, and one user's data is served to another.
- **Data that depends on who is asking** (permission, department), without the scope in the key.
- **Data that changes on every request**, or a read that is already cheap: the cache only adds risk.
- **State that decides a write** without a check in the database: the cache informs, the database guarantees.

### HTTP caching

An authenticated route responds with `Cache-Control: no-store` — that is the default, and the global filter/interceptor in `core/` applies it. A static file or public, stable data may use `public, max-age=…` with `ETag`, and revalidation returns `304` with no body. When in doubt, `no-store`.

### Queue: slow work outside the request

What the user **does not need to wait for** goes to the queue: email, PDF generation, import, heavy recalculation, external integration. What the response needs to show stays in the request.

```ts
// enrollments.service.ts — writes, and only then enqueues
async create(dto: CreateEnrollmentDto) {
  await this.assertCourseIsOpen(dto.courseId);
  await this.assertNotEnrolled(dto.courseId, dto.studentEmail);
  const enrollment = await this.repository.create(dto);
  await this.emails.add('welcome', { enrollmentId: enrollment.id }, { jobId: `welcome-${enrollment.id}` });
  return enrollment;
}

// enrollments.jobs.ts — non-HTTP entry point: receives and delegates
@Processor(ENROLLMENT_EMAILS_QUEUE)
export class EnrollmentsJobs extends WorkerHost {
  constructor(private readonly service: EnrollmentsService) {
    super();
  }

  async process(job: Job<{ enrollmentId: number }>) {
    await this.service.sendWelcome(job.data.enrollmentId);
  }
}
```

Rules for each job:

- **Payload of ids only.** The job re-reads the current state; personal data is not stored as plain text in Redis. The `requestId` of whoever enqueued goes along, to link the worker's log to the request's.
- **Deterministic `jobId`** (`welcome-<id>`): a second `add` of the same thing is ignored.
- **Retention together with the `jobId`:** `removeOnComplete` and `removeOnFail` with a time limit (`{ age: 3600 }`, `{ age: 7 * 24 * 3600 }`), the default in `core/queue`. While the completed job is in Redis, a new legitimate `add` with the same id (a resend requested from the screen) is silently ignored.
- **At-least-once delivery:** the job may run twice. Where the duplicate hurts (charge, payment, invoice), it records that it already did the work and checks before.
- **Retries with increasing wait** (default in `core/queue`), and a job that exhausts its retries stays recorded as failed for someone to look at — it never disappears.
- **Enqueue after the commit**, never inside `$transaction`, when the loss is tolerable or there is a resend. A consequence that cannot be lost goes through the **outbox** (below).
- `<module>.jobs.ts` is the controller's counterpart: receives, delegates to the service, does not decide. The service enqueues through `@InjectQueue`, just as it throws `HttpException`: it is Nest infrastructure that the standard accepts.

### Outbox: the consequence that cannot be lost

Between the commit and the `add` the process may die, and the consequence is lost. The outbox closes that window: the message is written **in the same transaction** as the data, in a table of the module itself, and a reader delivers it to the queue.

```ts
// enrollments.repository.ts — the data and the message in the same transaction, tables of the same owner
async createWithInvite(data: CreateEnrollmentDto) {
  return this.db.$transaction(async (tx) => {
    const enrollment = await tx.enrollment.create({ data, select: ENROLLMENT_SUMMARY });
    await tx.enrollmentOutbox.create({ data: { kind: 'invite', enrollmentId: enrollment.id } });
    return enrollment;
  });
}

// enrollments.jobs.ts — repeatable job: reads the outbox and delivers to the queue
async relayOutbox() {
  await this.service.relayOutbox(); // claimPending (FOR UPDATE SKIP LOCKED) → queue.add with jobId = row id → markSent
}
```

- The table belongs **to the module** (`enrollment_outbox`), written and read only by its repository: the outbox makes no exception to the single owner.
- The reader delivers at least once; the `jobId` equal to the row id and the idempotent job absorb the repetition.
- **Reader, in steps** (the same ladder as in `queries.md`):
  1. **polling**: a repeatable queue job, with the Postgres and BullMQ that already exist;
  2. **CDC** (Debezium reading the Postgres log, `wal_level=logical`): only when the measured delay or volume of polling hurts. The outbox table does not change; what reads it changes.

### Scheduling

A periodic task also enters through `<module>.jobs.ts` and delegates to the service. `@Cron` from `@nestjs/schedule` runs **on each instance**: with two instances, the cleanup runs twice. While there is only one instance, `@Cron` works; with more than one, the task becomes a **repeatable job** of the queue, which runs once across the set.

### Rate limiting

Login, "forgot password", sending email and a public route with a body have a limit (`@nestjs/throttler`, declared in the controller). The default counter is in memory and valid per instance; with more than one instance, the throttler's storage moves to Redis.

### Environment

- Redis in `core/` (`REDIS_HOST`, `REDIS_PORT`), local through a container.
- A unit test uses a double for `CacheStore` and `Queue`; the service spec verifies the `add` with the right `jobId`.
- The e2e runs with the test environment's Redis, or with Keyv's in-memory store through configuration — and the invalidation test runs against the real store at least once.

## 4. Checklist

- [ ] Is there a measured number that justifies the cache, and have the steps in `queries.md` already been done?
- [ ] Are the four answers written: pain, key, TTL, who invalidates?
- [ ] Does the cache live in the repository of the table's **owner**, behind `CacheStore`?
- [ ] Does every repository write that changes the cached slice invalidate the key?
- [ ] Does no module cache another owner's data?
- [ ] Is no authenticated route response cached by URL; does per-user data have the scope in the key?
- [ ] Is absence not cached; does the TTL have variation; does a hot key have single-flight?
- [ ] Does the job carry only ids, have a deterministic `jobId` with retention (`removeOnComplete`/`removeOnFail`) and is it safe to run twice?
- [ ] Is the job enqueued after the commit and does it enter through `<module>.jobs.ts`, which only delegates?
- [ ] Does a consequence that cannot be lost go through the module's outbox, written in the same transaction, read by polling (CDC only with measured pain)?
- [ ] Is a periodic task with more than one instance a repeatable job, not `@Cron`?
- [ ] Does a sensitive route have a limit, with shared storage when there is more than one instance?

## 5. Cross-links

- The complete `CacheStore`, queue and `Mailer`: `worked-example.md`.
- The steps that come before the cache: `queries.md`.
- Why only the owner may cache and invalidate: `table-ownership.md`.
- Where `<module>.jobs.ts` fits in the set: `module-anatomy.md`.
- **Encapsulate Redis behind an interface of our own:** `../../clean-code/reference/boundaries.md`.
- **A new package (Redis, queue, throttler) only by the criteria:** `../../clean-code/reference/complexity-and-dependencies.md`.
- **State race and atomic operation:** `../../clean-code/reference/design-and-concurrency.md`.
