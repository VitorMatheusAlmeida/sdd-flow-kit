# Vocabulary and order — operation names, errors, DTO and tests

## 1. Principle

A module's operations use a **fixed vocabulary** — `findAll`, `findOne`, `findById`, `create`, `update`, `delete` — and whatever is not one of these gets a **purpose** name, never a column-cut name. A business failure is signaled by the **service**, with the right `HttpException` and the message of the domain concept; absence is converted into 404 in the *look-before* pattern; a database constraint violation is left to the global filter, which answers generically.

## 2. Why

A fixed vocabulary eliminates one decision per method. When `findStatus`, `findDetail`, `findWithLessons` and `findTitleById` coexist, the name describes **the column cut** the method returns — information that changes every time the query changes, and that forces you to open the repository to know which one to use. `findById` and `findOne` describe **the question**, which does not change.

*Look-before* solves a contract problem: if `update` trusts the ORM error to detect absence, the caller receives a technical error that has to be translated far from the cause. With `findById` throwing 404 beforehand, the error is born with status and message at the exact point of failure, and the data read stays at hand for the following validations.

The message speaking the domain is not fussiness: it **reaches the API consumer raw** and is usually shown to the user as is. "This course is already published" is usable; "course 12 isPublished=true" leaks the property name, the id and the language of the code.

## 3. Example

All snippets are from the [worked example](./worked-example.md).

### The vocabulary

| Name | Returns | Use |
|---|---|---|
| `findAll(filters)` | page, with deterministic `orderBy` and the `total` for the same filters | listing |
| `findOne(id)` | detail, with what the detail screen uses | detail screen |
| `findById(id)` | lean read | existence guard (look-before), and use by the parent |
| `create(dto)` | the created entity | |
| `update(id, dto)` | the updated entity | |
| `delete(id)` | the removed or deactivated entity | |

An operation outside this list gets a name from its **purpose**: `publish`, `cancel`, `reorder`, `addLesson`, `countByCourse`, `existsAtPosition`, `applyOrder`. The test of the name is a question: does it say *what the operation does for the business*, or *which columns it brings*? The second case fails.

Whether `delete` is physical removal or deactivation is a domain decision, not a standard one — what the rule requires is that the name be `delete` in both, and that Swagger say which. When the deactivation has a name of its own in the business (cancelling an enrollment), it is a purpose operation: `cancel`.

### Look-before, and what it replaces

**Bad** — a guard that throws away what it read, a private method that does not say what it returns, and a message with an id:

```ts
async publish(id: number) {
  await this.ensureExists(id);
  const course = await this.repository.findStatus(id); // second read of the same row
  if (course.isPublished) throw new UnprocessableEntityException(`Course ${id} already published`);
  return this.repository.update(id, { isPublished: true });
}

private async ensureExists(id: number) {
  const course = await this.repository.findStatus(id);
  if (!course) throw new NotFoundException(`Course ${id} was not found`);
}
```

**Good** — the guard is a named read, and the result is reused:

```ts
async findById(id: number) {
  const course = await this.repository.findById(id);
  if (!course) throw new NotFoundException('Course not found');
  return course;
}

async publish(id: number) {
  const course = await this.findById(id);     // one read, and the data stays at hand
  this.assertNotPublished(course);            // validates without touching the database
  const lessonCount = await this.lessonsService.countByCourse(id);
  this.assertHasLessons(lessonCount);
  return this.repository.update(id, { isPublished: true });
}
```

`findById` is **public** on purpose: the parent uses it as look-before before coordinating the child (`addLesson`).

The repository returns `T | null` on a read by id — absence is a value at the persistence boundary. **Only there**: the service converts it into 404 on the next line, and from there outward `null` does not circulate as an error signal.

### Private methods with an intent prefix

`assert*` validates and throws; `compute*` calculates and returns, with no side effect:

```ts
private assertNotPublished(course: { isPublished: boolean }) {
  if (course.isPublished) throw new UnprocessableEntityException('This course is already published');
}

private computeOrder(lessonIds: number[]): LessonOrder[] {
  return lessonIds.map((lessonId, index) => ({ lessonId, position: index + 1 }));
}
```

The prefix answers from the outside whether the call can interrupt the flow — which is the only thing the caller needs to know to read the public method.

### Errors: who throws, which one, and with what message

| Situation | Who handles it | Response |
|---|---|---|
| does not exist | service (look-before) | `NotFoundException` (404) |
| malformed input | DTO (`ValidationPipe`) | 400 with the rule's message |
| predictable conflict with existing data | service, checking beforehand | `ConflictException` (409) with the concept's phrase |
| business rule refuses a valid state | service (`assert*`) | `UnprocessableEntityException` (422) |
| no permission for the operation | guard, or service when it depends on the data | `ForbiddenException` (403) |
| database constraint violation (uniqueness, FK, row that vanished) | global filter in `core/` | 409 or 404 with a **generic** message |

The two layers **always** coexist: the service handles what the domain can name, and the global filter is the safety net for what slipped through. Neither replaces the other: look-before does not go away because the filter exists, and the filter does not go away because the service checks.

The repository does **not** catch ORM errors. The database constraint is the guarantee; when the phrase needs to name the concept, the service checks beforehand and the database remains as the safety net:

```ts
async create(dto: CreateEnrollmentDto) {
  await this.assertCourseIsOpen(dto.courseId);
  await this.assertNotEnrolled(dto.courseId, dto.studentEmail);      // concept's phrase on the normal path
  const enrollment = await this.repository.create(dto);              // @@unique catches the race: generic 409
  await this.emails.add('welcome', { enrollmentId: enrollment.id }, { jobId: `welcome-${enrollment.id}` });
  return enrollment;
}

private async assertNotEnrolled(courseId: number, studentEmail: string) {
  const isEnrolled = await this.repository.existsForStudent(courseId, studentEmail);
  if (isEnrolled) throw new ConflictException('This student is already enrolled in this course');
}
```

**The message** names the concept, in the user's language, **without** an id, field name, constraint name or ORM detail. The technical context (operation, id, cause) goes to the **log**, never to the message. The global filter never passes on a raw database message: the constraint name, column and Postgres `detail` (which may contain the whole row, with personal data) go neither to the response nor to the log.

### Order inside the file

**Repository:** cut constants and exported types at the top; reads, then writes. **Service:** public methods grouped by use case, private ones at the end, `assert*` before `compute*`. **Controller:** reads before writes — with one concrete caveat: a literal route declared **before** a parametric route of the same method and level, otherwise the parameter captures the literal (`GET /courses/published` after `GET /courses/:id` returns a conversion error).

The fixed order is what groups; separator comments (`// ─── Reads ───`) are not used. A comment only records a **why** that the code does not say — an invariant, the reason for an order (see `../../clean-code/reference/comments.md`).

### Repeated request

The network drops after the server wrote, and the client resends. The same request cannot become two records:
- **Natural key first.** When the record has one (course and student in the enrollment), it is `@@unique`, the service checks beforehand to give the concept's phrase, and the database catches the race. No extra table.
- **`Idempotency-Key` when there is no natural key and repeating is costly** (billing, invoice issuing). The header follows the IETF draft (*The Idempotency-Key HTTP Header Field*, not yet an RFC). The module stores key, person, body digest, response and expiry, in a table of its own:

| Situation | Response |
|---|---|
| new key | executes and stores the response |
| same key, same body | returns the stored response, without executing |
| same key, different body | 422 |
| same key, the first still running | 409 |
| route that requires the key, without it | 400 |

The worked example has no operation without a natural key: the enrollment is solved with `@@unique([courseId, studentEmail])`.

### DTO

Every external input goes through a DTO with `class-validator`, and **each rule carries a message** in the user's language, naming the concept:

```ts
export class CreateEnrollmentDto {
  @ApiProperty({ example: 12 })
  @IsInt({ message: 'The selected course is invalid' })
  courseId: number;

  @ApiProperty({ example: 'student@example.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(254, { message: 'The email may contain at most 254 characters' })
  studentEmail: string;
}
```

`UpdateDto extends PartialType(CreateDto, { skipNullProperties: false })`: without `skipNullProperties: false`, `null` gets through a required field and blows up in the database instead of at the edge.

```ts
export class UpdateCourseDto extends PartialType(CreateCourseDto, { skipNullProperties: false }) {}
```

A field the client must not edit does not go into the DTO: `isPublished` changes through the `publish` operation, which has its own rule.

A nested object needs `@ValidateNested({ each: true })` **and** `@Type(() => Dto)` — without `@Type`, `class-transformer` does not instantiate and the validation of the nested object is silently ignored.

### Tests for the two layers with behavior

**Service spec** — a double for the repository, for the child's service and for each port; the happy path and **each exception** thrown:

```ts
describe('CoursesService.publish', () => {
  const repository = { findById: jest.fn(), update: jest.fn() };
  const lessonsService = { countByCourse: jest.fn() };
  const service = new CoursesService(repository as never, lessonsService as never);

  beforeEach(() => jest.resetAllMocks());

  it('refuses to publish a course without lessons', async () => {
    repository.findById.mockResolvedValue({ id: 1, isPublished: false });
    lessonsService.countByCourse.mockResolvedValue(0);

    const publishing = service.publish(1);

    await expect(publishing).rejects.toThrow(UnprocessableEntityException);
    expect(repository.update).not.toHaveBeenCalled();
  });
});
```

**Controller spec** — lighter: it instantiates the class with a double of the service and checks **only the delegation**, because the rule is already covered in the service spec. Guard and per-route permission are tested in the contract test or in e2e, which boot the module with the decorators.

```ts
it('findOne passes the id along', async () => {
  const service = { findOne: jest.fn() };
  const controller = new CoursesController(service as never);

  await controller.findOne(7);

  expect(service.findOne).toHaveBeenCalledWith(7);
});
```

Refactoring a behavior requires a test covering it **before** the change. Acknowledged test debt is marked in the code with `TODO(<axis>): <what is missing>` — undeclared debt turns the rule into fiction.

## 4. Checklist

- [ ] Does every standard operation use the vocabulary name (`findAll`/`findOne`/`findById`/`create`/`update`/`delete`)?
- [ ] Is no method named after the column cut it returns?
- [ ] Does a non-standard operation have a business purpose name?
- [ ] Does `findById` throw 404 and is it called before `update`/`delete`/purpose operation?
- [ ] Is the look-before result reused, not discarded?
- [ ] Does `null` only appear in the repository's read return, and does the service convert it on the next line?
- [ ] Does a private method that throws have the `assert` prefix; a pure private method the `compute` prefix?
- [ ] Does the service throw the right `HttpException` (404/409/422/403), and does the repository not catch ORM errors?
- [ ] Is a conflict with its own phrase checked beforehand, with the database constraint kept as the guarantee?
- [ ] Does every message name the concept, with no id, field name, constraint or ORM detail — and does the technical context go to the log?
- [ ] In the repository, reads before writes; in the service, private methods at the end; no separator comments?
- [ ] In the controller, is the literal route declared before the parametric one of the same method and level?
- [ ] Does every DTO field have a message per rule, in the user's language?
- [ ] Does `UpdateDto` extend `PartialType(CreateDto)` with `skipNullProperties: false`?
- [ ] Does a nested object have `@ValidateNested` **and** `@Type(() => Dto)`?
- [ ] Do service specs (with each exception) and controller specs (delegation) exist?
- [ ] Did the changed behavior already have a test **before** the change?

## 5. Cross-links

- The whole set, where the snippets come from: `worked-example.md`.
- Where each of these files lives: `module-anatomy.md`.
- **Names reveal intent:** `../../clean-code/reference/names.md`.
- **A function does one thing, at one level of abstraction:** `../../clean-code/reference/functions.md`.
- **Exception instead of error code; where `null` may appear:** `../../clean-code/reference/error-handling.md`.
- **Comment only for the why:** `../../clean-code/reference/comments.md`.
- **F.I.R.S.T. and clean tests:** `../../clean-code/reference/clean-tests.md`.
- **Test before refactoring:** `../../clean-code/reference/refactoring.md`.
