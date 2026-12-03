# Table ownership — single owner, ports and adapters

## 1. Principle

Every table has **exactly one** owner module: the one whose repository queries and persists it. Only the owner builds queries over it. Data from another domain is obtained through a **port that the consumer declares** and an **adapter that the owner implements and registers** — never by importing someone else's service nor by navigating to their table through a relation.

## 2. Why

With the ORM client available in every module, without this rule the **database schema becomes the global shared contract**. Renaming or moving a column starts to break, in cascade, every module that read it — far from where the decision was made, and with no way for the author of the change to know who depends on it. With a single owner, the reach of a schema change stays within the owner and its adapters.

The port being declared **by the consumer** is what inverts the dependency. If the provider defined the interface, it would tend to mirror its table, and the consumer would inherit the vocabulary of someone else's database. Declared by the consumer, it exposes only what the consumer uses and speaks its language; when the owner changes the schema, the **adapter absorbs** the change.

The adapter being **registered by the owner** is what keeps the concrete class hidden. The consumer imports the owner's module and receives only the token; it never imports the adapter class, nor knows that there is a database on the other side.

And there is a gain that shows up in practice: **the owner validates its own data**. Instead of the consumer querying someone else's table to check whether a course is open, it asks the owner — who knows what "open" means in that domain (exists? published? has seats?).

## 3. Example

All snippets are from the [worked example](./worked-example.md).

### The complete arrangement

```text
consumer/ports/<resource>.provider.ts    interface I<Resource>Provider              ← leaf, declared by the consumer
consumer/<consumer>.tokens.ts            export const <RESOURCE>_PROVIDER = Symbol(…) ← leaf, declared by the consumer
provider/adapters/<resource>.adapter.ts  class <Resource>DbAdapter implements I<Resource>Provider
provider/<provider>.module.ts            providers: [{ provide: <RESOURCE>_PROVIDER, useClass: <Resource>DbAdapter }]
                                         exports: [<RESOURCE>_PROVIDER]
consumer/<consumer>.module.ts            imports: [<Provider>Module]
```

**The port, declared by the consumer.** Only the methods it uses, in its vocabulary:

```ts
// enrollments/ports/course-catalog.provider.ts
export interface ICourseCatalogProvider {
  isOpenForEnrollment(courseId: number): Promise<boolean>;
  findTitles(courseIds: number[]): Promise<Map<number, string>>;
}
```

**The token, in the consumer's `tokens.ts`:**

```ts
// enrollments/enrollments.tokens.ts
export const COURSE_CATALOG_PROVIDER = Symbol('ICourseCatalogProvider');
```

**The adapter, implemented by the owner:**

```ts
// courses/adapters/course-catalog.adapter.ts
@Injectable()
export class CourseCatalogDbAdapter implements ICourseCatalogProvider {
  constructor(
    private readonly db: DatabaseService,
    private readonly repository: CoursesRepository,
  ) {}

  async isOpenForEnrollment(courseId: number): Promise<boolean> {
    const course = await this.repository.findById(courseId); // the read that already exists, with its cache
    return course?.isPublished === true;
  }

  async findTitles(courseIds: number[]): Promise<Map<number, string>> {
    const courses = await this.db.course.findMany({
      where: { id: { in: courseIds } },
      select: { id: true, title: true },
    });
    return new Map(courses.map((course) => [course.id, course.title]));
  }
}
```

**The registration, in the owner's module, which exports the token:**

```ts
// courses/courses.module.ts
@Module({
  imports: [LessonsModule],
  controllers: [CoursesController],
  providers: [
    CoursesService,
    CoursesRepository,
    { provide: COURSE_CATALOG_PROVIDER, useClass: CourseCatalogDbAdapter },
  ],
  exports: [COURSE_CATALOG_PROVIDER],
})
export class CoursesModule {}
```

**The consumption, through the interface:**

```ts
// enrollments/enrollments.module.ts
@Module({
  imports: [CoursesModule],
  controllers: [EnrollmentsController],
  providers: [EnrollmentsService, EnrollmentsRepository],
})
export class EnrollmentsModule {}

// enrollments/enrollments.service.ts
constructor(
  private readonly repository: EnrollmentsRepository,
  @Inject(COURSE_CATALOG_PROVIDER) private readonly courseCatalog: ICourseCatalogProvider,
) {}
```

### Why this does not create a cycle

The **consumer's** module imports the **provider's** module — that is the only arrow between modules. The provider, in turn, imports **two leaf files** from the consumer: the port and the token. It is not a cycle because a leaf imports nothing back: the provider knows the contract the consumer wrote, and nothing else of it — no service, no module, no DTO.

**Concrete rule:** port and token contain only interfaces, primitive types and `Symbol`. No `import` of a service, a module, a DTO with decorators, or the ORM client.

### The port exposes the minimum, in the consumer's vocabulary

**Bad** — the port returns the table row, and the database vocabulary leaks:

```ts
export interface ICourseCatalogProvider {
  findById(id: number): Promise<Course>; // ORM type, all columns
}
```

Whoever consumes it comes to depend on everything, including what it does not use; and a new column in the owner changes the consumer's type.

**Good** — only what the consumer uses, with names from its own domain:

```ts
export interface ICourseCatalogProvider {
  isOpenForEnrollment(courseId: number): Promise<boolean>;
}
```

The port answers the consumer's **question** ("is it open for enrollment?"), it does not hand over the data for the consumer to decide. And it does not return `null`: it either answers with a domain value (`boolean`, list, `Map` that may come back empty), or it throws.

If two consumers need different cuts, there are **two ports**. A single adapter can implement both — structural typing handles it, and the owner still has one place to maintain.

### Someone else's data in a listing: in batch

The enrollments listing shows the course title. The temptation is `include`; the rule calls for the port — and the port resolves the whole page in one query:

```ts
// enrollments/enrollments.service.ts
async findAll(query: FindEnrollmentsDto) {
  const page = await this.repository.findAll(query);
  const titles = await this.courseCatalog.findTitles(page.items.map((enrollment) => enrollment.courseId));
  const items = page.items.map((enrollment) => ({ ...enrollment, courseTitle: titles.get(enrollment.courseId) }));
  return { ...page, items };
}
```

One question per item would be N+1. One question per page costs one query and keeps the boundary.

### The foreign key is not access

A table may have an FK to another owner's table, and **should**: referential integrity is the database's responsibility.

What the rule forbids is the **query** crossing over:

```ts
// ✅ filtering by the table's own column is allowed
where: { courseId }

// ❌ filtering by a column of the other owner's table
where: { course: { isPublished: true } }

// ❌ navigating to the other owner's table
include: { course: { select: { title: true } } }

// ❌ querying someone else's table directly
this.db.course.findMany(...)
```

The course title and status come through the port. The relation is declared in the schema for integrity, not to be navigated.

### The exception, and how to declare it

A read query that can only be resolved with a join between domains — a report, a listing with a cross filter and pagination over the result — **may** cross over, so as not to trade a join for N+1 or for wrong pagination. The exception needs two things: to be **explicit** (recorded in the PR or in a `TODO(<axis>): <reason>` in the code) and to be **localized** (a dedicated read model, not someone else's access scattered across the modules).

There is no such thing as a silent exception. The difference between "justified exception" and "broken rule" is only the record.

Before the exception, one question: does the listing only **display** the foreign data, or does it need to **filter, sort or paginate** by it? If it only displays and the data is against the direction of the graph (the owner cannot be asked without creating a cycle), the client composes the two routes, each from its owner, and there is no exception. The read model is for when the database needs the data to assemble the page (`cross-module-writes.md`, rule 6).

### Command through the port

The port also carries a **command**, besides a question: when whoever knows the rule is not the table owner, it validates and sends the whole write to the owner (`registerMembers(groupId, members)`), which writes in a transaction of its own. The command:
- has a purpose-named name;
- receives what is needed in primitive types;
- is idempotent when it can be repeated;
- never receives `tx`.

If the sender also writes something of its own in the same request, every business refusal is checked before the first write. If the command can be refused by a rule of the owner (an email already in use, for example), it becomes a step of its own (`cross-module-writes.md`, rule 2).

### Who may touch the database

Inside a module, only `*.repository.ts` and `adapters/**` import the client and the `Prisma.*` types. The adapter is the second legitimate entry point because it **is** the persistence implementation that the owner exposes — and keeping it out of the repository prevents the repository from growing methods that exist only to serve third parties.

### Aggregate: several tables, one owner

A module (or submodule) owns several tables when they form an aggregate — the root, the dependent children and the joins. They are written together, by the owner's repository, through a *nested write* or a transaction. `enrollments` owns `enrollments` and `completed_lessons`: a completed lesson does not exist without the enrollment, so the join lives in the `enrollments` set and does not get a module of its own. The FK from `completed_lessons` to `lessons` guarantees that the lesson exists; any further rule about the lesson (belonging to the same course, being published) is a question to the owner of the lessons, through a port.

**The aggregate is small** (Vernon, *Effective Aggregate Design*): only what has to be right **together and immediately**, the invariant, goes into it. The test is a question: "if this table were a moment behind the root, would any rule break?". If nothing breaks, it is another aggregate, in the same module or another, updated as a consequence (`cross-module-writes.md`, rule 4). In `courses`, the gap-free order of lessons is an invariant, so the positions change together; a view counter is not, and stays out.

A large aggregate charges three times: every edit competes for the same root version, even when two people touch different parts; each operation reads and writes more than it needs; and the transaction grows up to the time limit.

## 4. Checklist

- [ ] Does each table have a single module whose repository queries it?
- [ ] Does no module query another owner's table — neither directly, nor via `include`/`select`/`where` through a relation?
- [ ] Is every port declared by **whoever consumes it**, in `ports/`, with the token in its `tokens.ts`?
- [ ] Are port and token leaves — with no import of a service, module, DTO or ORM?
- [ ] Does the port answer the consumer's question, with the minimum, without returning `null` or the table row?
- [ ] Does the adapter live in the **owner's** `adapters/`, which registers it and **exports the token**?
- [ ] Does the consumer import the owner's module and never the adapter class?
- [ ] Does foreign data in a listing come in batch, in one query per page?
- [ ] Does no module cache another owner's data (whoever caches and invalidates is the owner, behind the port)?
- [ ] Does the aggregate have only what the invariant requires, with the rest being another aggregate updated as a consequence?
- [ ] Does the FK between domains exist in the schema, but no query navigates through it?
- [ ] Is every join between domains recorded with a reason and localized in a read model?
- [ ] Is a listing that only displays data against the arrow composed on the client, and not turned into an exception?
- [ ] Does a command through the port have a purpose-named name, primitive types and no `tx`? Is a command that can be refused by the owner a step of its own?
- [ ] Do only `*.repository.ts` and `adapters/**` import the Prisma client and types?

## 5. Cross-links

- The whole set, with the `enrollments` port and the `courses` adapter: `worked-example.md`.
- Where the owner lives when the aggregate grows: `submodules.md`.
- FK, join and `onDelete` conventions: `prisma-modeling.md`.
- **Encapsulating what comes from outside behind an interface of its own:** `../../clean-code/reference/fronteiras.md`.
- Batch through the port, pagination and index: `queries.md`.
- Only the owner caches and invalidates its own data: `cache-and-queues.md`.
