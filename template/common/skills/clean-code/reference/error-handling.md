# Error handling — Clean Code, ch. 7

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

Treat errors as a concern **separate** from the happy path. Use **exceptions** — not error codes, nor `null` travelling around; the message speaks to **whoever uses the system**, the technical context goes to the **log**; and classify the exception by what the **caller** needs to decide. In a NestJS backend the arrangement is fixed: the service throws the right `HttpException`, and database errors are left to a global exception filter that answers generically.

## Why it matters

- Error codes and `null` checks **mix** with the logic and hide it. An exception separates "what to do" from "if it goes wrong" — each can be read on its own.
- A `null` that leaks becomes `Cannot read properties of null` **far from its origin**; the caller pays for a decision that was not theirs.
- The message reaches the user raw. An id, a field name or an ORM code in it confuses the reader and leaks the internal structure.
- **TS has no checked exceptions**: nothing in the signature says what a function throws. That makes the `assert*` prefix and the right exception at the exact point of failure even more important.

## The rules (with examples in our stack)

### 1. Exceptions, not error codes
An error code forces the caller to check and branch at every step. An exception keeps the happy path clean.
```ts
// bad: the caller has to check and branch
const result = await this.cancel(id);
if (result === CancelResult.NotFound) { /* ... */ }
// good: the happy path stays clean; the error response leaves through the NestJS filter
await this.cancel(id); // throws NotFoundException or UnprocessableEntityException
```

### 2. `null` only at the persistence edge — and converted right away
`T | null` spreads `if (x)` over every caller. The only legitimate source is a repository read by id: absence is a value there. The service converts it into an exception **on the next line**, once, and from there on `null` does not travel.
```ts
// bad: null goes through the service and every caller must remember to check
async findById(id: number) {
  return this.repository.findById(id); // Promise<Course | null>
}
// good: absence becomes a 404 once, at the origin
async findById(id: number) {
  const course = await this.repository.findById(id);
  if (!course) throw new NotFoundException('Course not found');
  return course;
}
```
When "not having it" is a normal answer, it is not an error: return an empty list, `false` or a default value (rule 5).

### 3. The message is for the user; the context is for the log
The message names the **domain concept**, in the product language, with no id, field name, constraint name or ORM detail. The technical context (operation, id, cause) goes to the log when the failure is unexpected.
```ts
// bad: id, technical name and the code's language in the user's face
throw new ConflictException(`Enrollment ${courseId}/${studentEmail} duplicated`);
// good
throw new ConflictException('This student is already enrolled in this course');
```

### 4. Classify by what the caller needs — and do not catch the ORM
In NestJS the final caller is the HTTP client, and the `HttpException` hierarchy is the classification: 404 does not exist, 409 conflict, 422 a rule refuses, 403 no permission. The **service** throws. The Prisma error is **not** caught in the service nor in the repository: a database constraint violation goes up to the global filter, which answers with a generic status and message. When the sentence must name the concept, the service **checks first**, and the database constraint remains as the guarantee.
```ts
// bad: the service knows Prisma's error code
try {
  return await this.repository.create(dto);
} catch (error) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    throw new ConflictException('This student is already enrolled in this course');
  }
  throw error;
}
// good: the sentence comes from the check; the rare race falls into the filter's generic 409
await this.assertNotEnrolled(dto.courseId, dto.studentEmail);
return this.repository.create(dto);
```

### 5. Define the normal flow (Special Case) — do not treat the expected as an error
When the "exception" is a **common** business case, return a normal value instead of spreading `try/catch`.
```ts
// bad: "course without lessons" treated as an error
let lessons: Lesson[];
try { lessons = await this.lessonsService.findAll(courseId); } catch { lessons = []; }
// good: an empty list is a normal answer
const lessons = await this.lessonsService.findAll(courseId); // [] when there are no lessons
```

### 6. Throw only `Error` — and never swallow the `catch`
`throw "text"` loses the stack trace; an empty `catch {}` hides the bug and lies that everything went fine. If you do not know how to handle it, **rethrow**.
```ts
// bad
try { await this.syncCatalog(); } catch {}            // the error vanishes without a trace
// good
try {
  await this.syncCatalog();
} catch (error) {
  this.logger.error('catalog sync failed', error);
  throw error;
}
```

> In the front, the same principle appears as an **Error Boundary** (render errors) and an **explicit error state** on fetches — do not swallow the error inside the component, and a failed load never becomes an empty list.

## Checklist (quick review)

- [ ] Does the function signal failure with an **exception**, not an error code?
- [ ] Does `null` appear only in the repository read, converted by the service on the next line?
- [ ] Does the message name the concept, in the product language, with no id, field, constraint or ORM detail?
- [ ] Does the service throw the right `HttpException` (404/409/422/403)?
- [ ] No `try/catch` of Prisma errors in the service or the repository? Does a specific sentence come from a prior check?
- [ ] Is a common business case a **normal flow** (Special Case), not a `try/catch`?
- [ ] Is no `catch` **empty**? Is what I cannot handle **rethrown**?

## Cross-links

- `functions.md` — the body of the `try` should be "one thing"; extract it into a well-named function.
- `objects-and-data.md` — Special Case is an object that wraps the exceptional case (Tell, Don't Ask).
- `boundaries.md` — Prisma is a boundary: only the repository touches it, and its errors do not leak inward.
- `smells.md` — "error code", "returned `null`" and "empty `catch`" are smells of this piece.
