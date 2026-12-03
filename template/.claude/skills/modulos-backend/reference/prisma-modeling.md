# Prisma modeling — schema conventions

## 1. Principle

The schema follows a fixed set of conventions: model in singular `PascalCase` and table in plural `snake_case` via `@@map`, `camelCase` fields, PK `Int @id @default(autoincrement())`, every instant in `@db.Timestamptz(3)`, editable entity with `createdAt` **and** `updatedAt`, natural key with `@unique`, and N:N relation always through an **explicit join table** with a composite primary key — never the ORM's implicit relation.

## 2. Why

The conventions exist so that the **shape** of a new table is not decided again in every migration. Each one pays a specific cost:

- **`@@map` with plural `snake_case`** keeps the database readable for people who query it outside the application (BI, `psql`) without forcing the code to give up `camelCase`. Without it, half of the tables are in one style and half in the other, and every manual query needs a prior look at the schema.
- **`Timestamptz`** stores the instant with a time zone. `timestamp` without a time zone stores an ambiguous wall-clock time, and the error only shows up when server, database and user are in different time zones — too late to fix the data already written.
- **`createdAt`/`updatedAt` on an editable entity** answers "when did this last change". "Who changed what" belongs to the module's audit table (`personal-data.md`). Where the table is append-only (event, join), `updatedAt` would be a column that never changes — noise.
- **Explicit join table** is the difference between being able to evolve the relation and not. The ORM's implicit relation creates a table that the schema does not describe: you cannot add a column (the completion date, the item's order), index from the other side, or write the migration without fighting the generator.
- **Natural key with `@unique`** moves the guarantee to the database. Checking for duplicates only in the service loses the race between two simultaneous requests.

## 3. Example

All snippets are from the [worked example](./worked-example.md).

### Entity

```prisma
model Course {
  id          Int          @id @default(autoincrement())
  title       String       @db.VarChar(120)
  description String?
  isPublished Boolean      @default(false)
  lessons     Lesson[]
  enrollments Enrollment[]
  createdAt   DateTime     @default(now()) @db.Timestamptz(3)
  updatedAt   DateTime     @updatedAt @db.Timestamptz(3)

  @@map("courses")
}
```

Field order: `id`, scalars, FKs, relations, `createdAt`/`updatedAt`, `@@` attributes. Reading two tables side by side is possible because the order is the same.

`@db.VarChar(n)` when there is a **business limit** (title, email, abbreviation); plain `String` for free text (description). The limit in the database and the `@MaxLength` in the DTO go together — the DTO gives the friendly message, the column guarantees.

### Explicit join table, with payload

```prisma
/// Join with payload, owner: enrollments. The lesson belongs to another owner: the FK exists, the navigation does not.
model CompletedLesson {
  enrollmentId Int
  lessonId     Int
  completedAt  DateTime   @default(now()) @db.Timestamptz(3)
  enrollment   Enrollment @relation(fields: [enrollmentId], references: [id], onDelete: Cascade)
  lesson       Lesson     @relation(fields: [lessonId], references: [id], onDelete: Restrict)

  @@id([enrollmentId, lessonId])
  @@index([lessonId])
  @@map("completed_lessons")
}
```

Points to copy:

- Composite `@@id([a, b])`: uniqueness of the pair is structural, not an extra index.
- `@@index` on the column that is **not** a prefix of the PK: without it, asking "who completed this lesson" scans the table.
- Different `onDelete` on the two ends, because the semantics are different (below).
- A join table does not carry `updatedAt`; the payload (`completedAt`) is the relation's data.

### `onDelete`: the choice is semantic

| Value | When | Meaning | In the worked example |
|---|---|---|---|
| `Cascade` | the row only exists because of the parent, **in the same aggregate** | disappears with the parent | `completed_lessons` → `enrollments` |
| `Restrict` | reference to data of another owner, or to a record that other data uses | prevents deleting the parent while there are children | `lessons` → `courses`, `completed_lessons` → `lessons` |
| `SetNull` | optional link that can be undone | the FK is nullable | — |

`Cascade` never crosses a domain boundary: deleting a lesson must not silently delete the enrollment history of another module. With `Restrict`, deleting an already completed lesson **fails** — and the failure becomes the generic 409 of the global filter instead of a silent loss. When the rule is "never delete", the pair is `Restrict` in the schema + a `delete` that deactivates in the code. A project may ban `Cascade` altogether; that decision is recorded in the project's own conventions.

### Uniqueness

```prisma
@@unique([courseId, position])      // composite: one lesson per position in each course
@@unique([courseId, studentEmail])  // natural key of the enrollment
```

Prisma generates the composite key for querying (`courseId_position`), and the repository uses it to answer purpose-named questions (`existsAtPosition`).

**Conditional** uniqueness — "only one active enrollment per student and course" — is the most underrated tool: it replaces a transaction with a constraint. In Postgres it is a partial unique index; where Prisma does not describe it, it is written in the migration SQL, with a `///` comment on the model recording that it exists.

### Indexes: by what the query filters

A composite index serves queries that filter by its **prefix**. `[a, b]` serves `where a` and `where a AND b`, not `where b` alone — which is why `@@unique([courseId, position])` already serves "lessons of the course", and `completed_lessons` needs the separate `@@index([lessonId])`. Index what the real queries filter and sort by — and remember that an index weighs on writes.

### Enum: when the set is closed and belongs to the domain

```prisma
enum EnrollmentStatus {
  ACTIVE
  CANCELLED
}
```

A state with a closed set is an enum, not a `String`: the database rejects a value outside the list and the client generates the type. The cost is that adding a value requires a migration — acceptable when the set changes by business decision, not by data.

A state column should **not** be nullable when the row only exists if there is something to evaluate: a null `status` and an absent row meaning the same thing is an ambiguity paid for in every `where`.

### Concurrent editing: `updatedAt` as a version

Two people open the same course; the one who saves last erases the other's change without knowing. An entity edited through a screen handles this with **optimistic control**: the screen returns the `updatedAt` it read, and the repository only writes if it has not changed (`updateMany` with `updatedAt` in the `where`, `count` 0 becomes `null` and the service answers 409). Full snippet in the worked example (`CoursesRepository.updateIfUnchanged`).

```text
Ana reads (12:00:00.120) ─────────── writes where updatedAt = 12:00:00.120 → count 1 ✓ (becomes 12:03:10.455)
Bia reads (12:00:00.120) ── writes where updatedAt = 12:00:00.120 → count 0 → 409 "reload" ✓
```

- It works because the precision is **3** (`Timestamptz(3)`), the same as JS `Date`: the value the screen read comes back identical. With precision 6, the `where` would never match and every edit would become a 409.
- `updatedAt` is set by the application: instances need synchronized clocks, and two saves in the same millisecond would get through (rare).
- Counters and stock do not use a version: atomic update (`increment`) or a short lock (`SELECT … FOR UPDATE`) in a transaction.

### Where the invariant is guaranteed

| Place | Guarantees | Cost |
|---|---|---|
| DTO | format, at the edge, with the friendly message | does not protect writes by another path |
| Service | rule that needs context, with the concept's phrase | loses the race between simultaneous requests |
| Database (`@unique`, `CHECK`, FK, trigger) | always | the violation arrives as a generic error, through the global filter |

Uniqueness and referential integrity stay **in the database**. A rule that depends on context stays in the service. Format stays in both. When the same invariant is in the service (by the phrase) and in the database (by the guarantee), it is not duplication: they are two different jobs.

When a constraint exists only in the migration SQL — `CHECK`, partial index, trigger —, record it on the model with a `///` comment, otherwise it disappears from the document everyone reads.

### The migration

A migration does **one** thing, and the generated SQL is reviewed before applying: unexpected `DROP COLUMN`, recreated type, order of operations that fails on a database with data. A schema change is forward and backward compatible when the deploy is not atomic — a new column enters as nullable, the code starts writing it, and only then does it become required.

## 4. Checklist

- [ ] Model in singular `PascalCase`, `@@map("snake_case_plural")`, `camelCase` fields?
- [ ] PK is `Int @id @default(autoincrement())` (or there is a recorded reason for it not to be)?
- [ ] Every instant `DateTime` has `@db.Timestamptz(3)`; calendar date uses `@db.Date`?
- [ ] Editable entity has `createdAt` **and** `updatedAt`; join/append-only has no `updatedAt`?
- [ ] `@db.VarChar(n)` where there is a business limit, and the DTO has the matching `@MaxLength`?
- [ ] Field order follows `id` → scalars → FKs → relations → timestamps → `@@`?
- [ ] Every N:N relation is an explicit table with `@@id([a, b])`, with no implicit ORM relation?
- [ ] Join table has an index on the column that is not a prefix of the PK?
- [ ] Each `onDelete` was chosen by semantics, and `Cascade` does not cross a domain boundary?
- [ ] Natural key has `@unique`; conditional uniqueness is in the database, recorded with `///`?
- [ ] Composite index serves the query that filters by its prefix?
- [ ] Closed-set state is an enum, and is not nullable when the row implies the state?
- [ ] The migration does one thing, the SQL was reviewed, and the change is forward compatible?

## 5. Cross-links

- The complete worked example schema: `worked-example.md`.
- Who queries each table: `table-ownership.md`.
- Where the DTO mirrors the column, and the generic filter: `operation-vocabulary-and-order.md`.
- Index confirmed by `EXPLAIN`, pagination and read model: `queries.md`.
