# Module anatomy — the set of files and what goes in each one

## 1. Principle

A backend module is a **flat** set of files at the root of its own folder — `<module>.module.ts`, `<module>.controller.ts`, `<module>.service.ts`, `<module>.repository.ts`, `<module>.tokens.ts` when the module declares a port, and `<module>.jobs.ts` when it has a queue or a schedule — accompanied by support folders with fixed names (`dto/`, `ports/`, `adapters/`, `helpers/`). There is **one** controller, **one** service and **one** repository per folder, and each has a responsibility that the other two do not invade.

## 2. Why

The three layers separate what changes for different reasons: **the protocol** (route, status, documentation), **the rule** (what the business decides) and **data access** (how it is read and written). In a single file, a route change drags the rule tests along and a query swap drags the HTTP contract along.

The **prefix** in the name (`courses.service.ts`, not `service.ts`) pays off in two real situations: an editor with fifteen tabs stays readable, and the `import` says where the class comes from without having to read the path. The prefix is **the folder name**, always: in `lessons/`, the files are `lessons.*`.

The layout being **flat**, rather than `services/`/`controllers/`/`repositories/`, is what keeps a use case readable in one place. A folder per layer forces you to open three directories to understand one flow and groups files by what they have in common mechanically; with ten use cases you end up with three folders of ten files and no hint of which three form a unit.

**One** of each per folder is what keeps the module from turning into a dumping ground: when the need for a second service appears, the answer is a named submodule, and the boundary decision happens there, explicitly, instead of becoming one more file in the pile.

## 3. Example

All snippets are from the [worked example](./worked-example.md).

**Bad** — growth handled by layer:

```text
courses/
├── courses.module.ts
├── controllers/
│   ├── courses.controller.ts
│   └── lessons.controller.ts
├── services/
│   ├── courses.service.ts
│   ├── lessons.service.ts
│   └── lesson-order.service.ts
└── repositories/
    ├── courses.repository.ts
    └── lessons.repository.ts
```

To understand "lessons" you open three folders, and nothing indicates that those three files are a unit.

**Good** — flat set at the root, subdomain with its own set:

```text
courses/
├── courses.module.ts
├── courses.controller.ts
├── courses.service.ts
├── courses.repository.ts
├── dto/
├── adapters/
└── lessons/
    ├── lessons.module.ts
    ├── lessons.controller.ts
    ├── lessons.service.ts
    ├── lessons.repository.ts
    └── dto/
```

### `<module>.controller.ts`

HTTP boundary: receives, validates through the DTO, delegates, documents. Injects the dependency as `service`. Guard declared on the class, `@ApiTags` in the plural of the resource, one `@ApiResponse` per possible status, `ParseIntPipe` on numeric route parameters. `async` methods. No rule `if`, no repository access.

```ts
@UseGuards(AccessTokenGuard)
@ApiTags('Courses')
@Controller('courses')
export class CoursesController {
  constructor(private readonly service: CoursesService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Detalhar curso, com as aulas' })
  @ApiResponse({ status: 200, description: 'Curso retornado.' })
  @ApiResponse({ status: 404, description: 'Course not found.' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }
}
```

On a route with a body, `@ApiBody` carries **examples named** after the case they illustrate (`apenasTitulo`, `comDescricao`), not a generic `default` — it is what the front end reads first.

### `<module>.service.ts`

The rule. Validates what the database does not validate, decides, orchestrates, and throws the right `HttpException` with the concept's message. It does not import the database client or `Prisma.*` types: it receives from the repository the types the repository exposes. Domain constant in the module scope, with a name that states the rule (`MAX_LESSONS_PER_COURSE`). Public methods first, private ones at the end with an intention prefix.

```ts
@Injectable()
export class CoursesService {
  constructor(
    private readonly repository: CoursesRepository,
    private readonly lessonsService: LessonsService,
  ) {}

  async publish(id: number) {
    const course = await this.findById(id);
    this.assertNotPublished(course);
    const lessonCount = await this.lessonsService.countByCourse(id);
    this.assertHasLessons(lessonCount);
    return this.repository.update(id, { isPublished: true });
  }

  private assertHasLessons(lessonCount: number) {
    if (lessonCount === 0) throw new UnprocessableEntityException('Um curso precisa de ao menos uma aula para ser publicado');
  }
}
```

### `<module>.repository.ts`

Queries and persists the module's tables — and is the **only** file in the module allowed to import the database client and the `Prisma.*` types (together with `adapters/`). No rules: it does not decide, does not validate format, does not choose a message, does not catch ORM errors — a constraint violation goes up to the global filter (see `operation-vocabulary-and-order.md`). A read by id returns `T | null`; turning absence into a 404 is the service's job. The cache, when measurement justifies it, also lives here, and writes in the same repository invalidate it (`cache-and-queues.md`).

On the shape of the query: a `select` used **in one place** is written in the query itself. When the same projection is reused by several methods, it becomes a constant at the top, typed against the schema:

```ts
const COURSE_SUMMARY = {
  id: true,
  title: true,
  isPublished: true,
  updatedAt: true,
} as const satisfies Prisma.CourseSelect;
```

The `satisfies` is what makes the constant break at build time when the schema changes, instead of silently no longer returning a field.

What the service passes in to write is a **repository type**, not a Prisma type:

```ts
export type CourseChanges = Partial<Pick<Course, 'title' | 'description' | 'isPublished'>>;

async update(id: number, changes: CourseChanges) {
  return this.db.course.update({ where: { id }, data: changes, select: COURSE_SUMMARY });
}
```

**A transaction lives inside the repository**, in a method named for its purpose. The `tx` never circulates outside — a service that receives `tx` as an argument is doing persistence. When the write is complex, **the service computes the plan** (pure, testable without a database) and **the repository applies the plan** in a transaction; the plan's type is exported by the repository and becomes the contract between the two:

```ts
// lessons.repository.ts
export interface LessonOrder {
  lessonId: number;
  position: number;
}

async applyOrder(order: LessonOrder[]) {
  // Temporary negative positions: @@unique([courseId, position]) does not allow swapping two lessons directly.
  await this.db.$transaction([
    ...order.map(({ lessonId }, index) =>
      this.db.lesson.update({ where: { id: lessonId }, data: { position: -(index + 1) } }),
    ),
    ...order.map(({ lessonId, position }) => this.db.lesson.update({ where: { id: lessonId }, data: { position } })),
  ]);
}

// lessons.service.ts
private computeOrder(lessonIds: number[]): LessonOrder[] {
  return lessonIds.map((lessonId, index) => ({ lessonId, position: index + 1 }));
}
```

### `<module>.module.ts`

Wiring only: `imports`, `controllers`, `providers`, `exports`. What is exported depends on who consumes it:

| Who consumes | What the module exports |
|---|---|
| a module from **another domain** | the port's **token** that the other module declared, provided here by the adapter |
| the **parent**, when this is a submodule | the service itself (same aggregate, no port) |

```ts
// courses.module.ts — owns the data, provides the port that enrollments declared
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

// lessons.module.ts — submodule, exports the service to the parent
@Module({
  controllers: [LessonsController],
  providers: [LessonsService, LessonsRepository],
  exports: [LessonsService],
})
export class LessonsModule {}
```

One domain's service is never exported to another domain: the other domain declares the port it needs.

### `<module>.jobs.ts`

The entry point that is not HTTP: the queue consumer (`@Processor`) and the scheduled task. It is the controller's counterpart — receives, delegates to the service, does not decide — and exists only when the module has a queue or a schedule. One per folder, like the others.

```ts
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

Payload, `jobId`, attempts and when to use a queue: `cache-and-queues.md`.

### `<module>.tokens.ts`

Exists when the module **declares** a port: one `Symbol` per port, one per line. A leaf file, with no imports.

```ts
// enrollments.tokens.ts
export const COURSE_CATALOG_PROVIDER = Symbol('ICourseCatalogProvider');
```

`Symbol`, not a string: a string collision between modules is silent and only shows up at runtime.

### Support folders

| Folder | Content | Rule |
|---|---|---|
| `dto/` | input validated with `class-validator`, one message per rule | `UpdateXDto extends PartialType(CreateXDto)`; lives in the module whose route receives it |
| `ports/` | the ports the module **consumes**, one per file: `<resource>.provider.ts` with `I<Resource>Provider` | leaf file: interfaces and primitive types, no imports |
| `adapters/` | what the module **serves** to others, implementing their port: `<resource>.adapter.ts` with `<Resource>DbAdapter` | may touch the database directly |
| `helpers/` | pure domain function reused by more than one file in the module | no state, no injection; if it needs a dependency, it is a service |
| `types.ts` | internal module types that do not belong to a single file | optional; **a port does not live here** |

### What stays outside the modules

Cross-cutting infrastructure lives in `core/`, grouped by type and imported file by file: `config/` (the environment, validated at startup), `database/`, `guards/`, `filters/`, `pipes/`, `validators/`, `logger/` (JSON logs and the `requestId`), `health/` (Terminus: database and Redis), and, when the project uses them, `cache/` (the `CacheStore` interface over Redis), `queue/` (the queue connection), `mail/` (the `Mailer` interface), `crypto/` (the `FieldCipher` interface) and `integrations/<service>/` (the external service client, which implements the consumer's port). A reusable validator and a transformation pipe belong to `core/`, not to the module that used them first.

No barrel (`index.ts`) in `core/`: the consumer imports the file. The NestJS documentation (Circular dependency) warns that barrel files cause circular dependencies and says to avoid them for module and provider classes, which `core/` holds; a barrel also loads every re-exported file in each test.

The global `ExceptionFilter` normalizes **the format** of every error response, the Nest default (`{ statusCode, message, error }`), which is what the front end reads, and translates a database constraint violation into a **generic**, friendly status and message (duplicate record → 409, record in use → 409, record that disappeared → 404), with no constraint name, column or Postgres `detail`. It does not replace throwing the right exception in the service: the filter never decides a business rule.

### Minimum observability

- **JSON log**, one line per event, with level, message and context; never a secret, token or personal data.
- **`requestId`:** the `core/` middleware reads `X-Request-Id` (or generates one), puts it in every log of the request and returns it in the response header. The job carries the `requestId` along with the ids, and the worker's log is linked to the log of the request that enqueued it.
- **`GET /health`** (Terminus): database and Redis responding. It is public, returns no detail and does not go through the throttler.
- Tracing and metrics (OpenTelemetry) only with measured pain.

## 4. Checklist

- [ ] Is there exactly **one** controller, **one** service and **one** repository in this folder?
- [ ] Are all files of the set prefixed with the **folder name**?
- [ ] Is there no `services/`, `controllers/` or `repositories/` folder?
- [ ] Is the controller free of rules — no business `if`, no repository access?
- [ ] `@ApiTags` in the plural, `@ApiOperation` and one `@ApiResponse` per possible status on each route?
- [ ] Does a numeric route parameter go through `ParseIntPipe`?
- [ ] Does the service import neither the database client nor `Prisma.*` types?
- [ ] Is the repository free of rules, free of messages and free of `try/catch` for ORM errors?
- [ ] Is every transaction inside the repository, named for its purpose, with no `tx` leaking?
- [ ] Does no transaction write to a table of another owner, and does a request that chains owners follow rule 2 of `cross-module-writes.md`?
- [ ] Is a projection used only once inline, and a reused projection a constant with `satisfies`?
- [ ] Does the module export a port token to another domain, and a service only to its own parent?
- [ ] Does `.tokens.ts` exist only if the module declares a port, and is each port in `ports/`?
- [ ] Do queue and schedule enter through a single `<module>.jobs.ts`, which only delegates to the service?
- [ ] Does `helpers/` have only pure functions; does `types.ts` hold no port?
- [ ] Is what is cross-cutting (validator, pipe, guard, filter) in `core/`, imported file by file, with no barrel?

## 5. Cross-links

- The whole set, where the snippets above come from: `worked-example.md`.
- When this folder needs a second set: `submodules.md`.
- Who may query which table: `table-ownership.md`.
- Operation names, errors and method order: `operation-vocabulary-and-order.md`.
- **One responsibility per class** — why there are three: `../../clean-code/reference/classes.md`.
- **A name reveals intent**, including for files and constants: `../../clean-code/reference/names.md`.
- **Encapsulate what comes from outside:** `../../clean-code/reference/boundaries.md`.
- Lean `select`, deterministic `orderBy`, no N+1, pagination: `queries.md`.
- Cache in the owner's repository, queue and `<module>.jobs.ts`: `cache-and-queues.md`.
