# Queries — measure, trim, batch, paginate, index

## 1. Principle

Performance is solved **in order**, and only with measured pain: first **measure**; then the query brings **only the slice** the screen uses, **in batches**, **paginated in the database** and served by an **index**; only when that is not enough do read models, cache and queues come in. The cheapest query is the one you do not make; the next cheapest is the one that brings little.

## 2. Why

Guessing the bottleneck is wrong most of the time, and every optimization costs complexity. The real waste in a backend with an ORM is almost always the same four: **over-fetching** (the whole row with relations nobody shows), **N+1** (one query per list item), **an unpaginated list** (which grows with use until it takes the screen down) and **a filter without an index** (a table scan). All four are fixed in the repository, with no new infrastructure — and a cache on top of a bad query only hides the problem until the day the key expires.

## 3. Example

All the snippets come from the [worked example](./worked-example.md).

### The ladder, in this order

| Step | When | Where |
|---|---|---|
| 1. **Measure** | always, before changing anything | query log, `EXPLAIN ANALYZE`, `pg_stat_statements`, p95 per route |
| 2. **Trim and batch** | over-fetching, N+1 | repository (`select`), batch port |
| 3. **Pagination** | list that grows with use | repository (`skip/take` or cursor + `count`) |
| 4. **Index** | filter or ordering scanning the table | schema (`@@index`) |
| 5. **Read model** | report that crosses domains or aggregates a lot | dedicated read module, materialized view |
| 6. **Cache** | repeated, expensive read of data that changes little | owner's repository (`cache-and-queues.md`) |
| 7. **Queue** | slow work the user does not need to wait for | `<modulo>.jobs.ts` (`cache-and-queues.md`) |

Skipping a step is the most common way to complicate things for nothing: a cache (6) to solve an N+1 (2) leaves the N+1 there, plus one more source of stale data.

### Measure

- **In development:** the Prisma query log with the duration shows how many queries a route fires — a list route that makes 21 queries for 20 items is an N+1, with nothing else needed.
- **On the suspect query:** `EXPLAIN ANALYZE` tells you whether Postgres scanned the table (`Seq Scan`) or used an index, and how long it really took.
- **In production:** `pg_stat_statements` sorts queries by mean time and by total time; the one with the highest total time weighs the most, even if each execution is fast.
- **Per route:** tracing (OpenTelemetry with the Nest and Prisma instrumentation) gives the p95 of each route and shows which query inside it dominates.

Record the before number and the after number. An optimization without both numbers is a guess.

### Trim: only what the screen uses

```ts
// courses.repository.ts
const COURSE_SUMMARY = {
  id: true,
  title: true,
  isPublished: true,
  updatedAt: true,
} as const satisfies Prisma.CourseSelect;

async findById(id: number) {
  return this.db.course.findUnique({ where: { id }, select: COURSE_SUMMARY });
}
```

Without `select`, Prisma brings every column; with `include`, it brings the whole relation. The route response is the slice — never the raw row.

### Batch: one query per page, not per item

**Bad** — the port is called inside the `map`, and the list becomes an N+1:

```ts
const items = await Promise.all(
  page.items.map(async (enrollment) => ({
    ...enrollment,
    courseTitle: await this.courseCatalog.findTitle(enrollment.courseId), // one query per item
  })),
);
```

**Good** — the port receives the page's ids and answers all at once:

```ts
const titles = await this.courseCatalog.findTitles(page.items.map((enrollment) => enrollment.courseId));
const items = page.items.map((enrollment) => ({ ...enrollment, courseTitle: titles.get(enrollment.courseId) }));
```

Inside the **aggregate itself**, the owner joins its own tables in one query (nested `select`); across **different owners**, the batch goes through the port. `include` into another owner's table remains forbidden, even if it "solves" the N+1 (`table-ownership.md`).

### Pagination in the database, with the total from the same filters

```ts
// enrollments.repository.ts
async findAll({ courseId, page, pageSize }: FindEnrollmentsDto) {
  const where = { courseId };
  const [items, total] = await this.db.$transaction([
    this.db.enrollment.findMany({
      where,
      select: ENROLLMENT_SUMMARY,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    this.db.enrollment.count({ where }),
  ]);
  return { items, total };
}
```

- The `where` is **a single variable**, used in both queries: the total never diverges from the page.
- The `orderBy` is **deterministic**: it ends on a unique column (`id`), otherwise the same row shows up on two pages.
- `pageSize` has a ceiling in the DTO (`@Max(100)`): without it, `pageSize=100000` is an unpaginated list.
- A deep page with a large `skip` gets slow, because the database reads and discards everything before it. A list that grows without end and is read in sequence (infinite scroll, export) uses a **cursor** (`cursor: { id }, skip: 1, take`), which goes straight to the point.

### Index: by what the query filters and orders on

The list above filters by `courseId` and orders by `createdAt`. The `@@unique([courseId, studentEmail])` already starts with `courseId`, so the filter is served. If `EXPLAIN ANALYZE` shows the ordering costing a lot on a large list, the index that serves it is `@@index([courseId, createdAt])`. An index is created from the measured plan, not as a precaution — each one weighs on writes (`prisma-modeling.md`).

### Short transaction

`$transaction` holds a pool connection until it finishes. Only database writes go inside it: no e-mail, HTTP call or waiting on a queue. External work comes **after** the commit — or goes to the queue.

Prisma cancels the interactive transaction after **5 s** by default (`timeout`) and rolls everything back. Raising the limit is a symptom, not a solution: a transaction that needs more time is doing work that does not belong to the database, or writing an aggregate that is too large.

```ts
// ✅ enrollments.service.ts — writes, and only then enqueues the e-mail
const enrollment = await this.repository.create(dto);
await this.emails.add('welcome', { enrollmentId: enrollment.id }, { jobId: `welcome-${enrollment.id}` });
```

### Read model: a read that crosses domains or aggregates a lot

A report that sums enrollments per course per month crosses domains and aggregates the whole table. It is not spread across the modules: it becomes a **dedicated read module** (the registered exception in `table-ownership.md`), and when the aggregation is heavy, a **materialized view** refreshed on a schedule with `REFRESH MATERIALIZED VIEW CONCURRENTLY` (which requires a unique index on the view and does not block reads). The report accepts minutes of delay; the operations screen does not — and that tolerance is what decides.

## 4. Checklist

- [ ] Is there a before number (queries per route, time, p95) — and will there be an after number?
- [ ] Does the query have a `select` with the slice the screen uses, without `include` of a whole relation?
- [ ] No query inside `map`/a loop: is data from other owners fetched in a batch through the port?
- [ ] Does every list paginate in the database, with a deterministic `orderBy`, a `pageSize` ceiling and a `total` from the same filters?
- [ ] Does a list that grows without end and is read in sequence use a cursor?
- [ ] Do the filter and ordering of the real queries have an index that serves them, confirmed in `EXPLAIN`?
- [ ] No external call inside `$transaction`?
- [ ] Does a report that crosses domains live in a read model, not spread across the modules?
- [ ] Did cache or queue only come in after the previous steps?

## 5. Cross-links

- The whole set, where the snippets come from: `worked-example.md`.
- Cache and queue, the last two steps: `cache-and-queues.md`.
- Why the batch goes through the port, and the read model exception: `table-ownership.md`.
- Composite index and the cost of each index: `prisma-modeling.md`.
- `findAll` and the read vocabulary: `operation-vocabulary-and-order.md`.
- Clarity before performance; measure before changing: `../../clean-code/reference/refactoring.md`.
