# Unit tests — Clean Code, ch. 9

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

Tests are **first-class** code — as important as production code, because they are what lets you **change** the code without fear. A clean test is, above all, **readable**, covers **one concept** and follows **F.I.R.S.T.**

## Why it matters

- Without tests, every change is a potential bug → you stop refactoring → the code rots. The test is what **enables** change.
- A **dirty** test is worse than a slow one: it costs more and more to maintain, until the team abandons it — and then you are back to the point above.
- Readability weighs **more** in a test: it is the **executable specification** of the behaviour. If it cannot be read, it documents nothing.

## The rules (with examples in our stack)

> Examples in Jest (the NestJS default); in Vitest the API is equivalent (`vi` instead of `jest`). The `it` name is the sentence of the behaviour.

### 1. F.I.R.S.T. — the five marks of a clean test
- **Fast** — fast, or you do not run it on every save.
- **Independent** — does not depend on another test nor on the execution order.
- **Repeatable** — same result in any environment (no network, real clock or production database).
- **Self-validating** — passes or fails on its own (a boolean); you do not read a log to decide.
- **Timely** — written with or before the production code (ideally).

### 2. Arrange-Act-Assert: three blocks, one concept
Each test **arranges**, **acts** and **asserts** — and covers **one** behaviour.
```ts
// good: three visible blocks, one concept ("refuses a repeated enrollment")
it('refuses to enrol a student who is already enrolled', async () => {
  courseCatalog.isOpenForEnrollment.mockResolvedValue(true);   // arrange
  repository.existsForStudent.mockResolvedValue(true);

  const enrolling = service.create(dto);                        // act

  await expect(enrolling).rejects.toThrow(ConflictException);  // assert
});
```

### 3. One concept per test (not "one assert", but one reason to fail)
Do not stack different behaviours in one `it`: each test should fail for **one** reason, with a name that describes the behaviour.
```ts
// bad: three concepts in one test; which one broke?
it('cancels an enrollment', async () => {
  expect(result.status).toBe('CANCELLED');
  expect(mailer.send).toHaveBeenCalled();
  expect(repository.cancel).toHaveBeenCalledTimes(1);
});
// good: one concept per it
it('marks the enrollment as cancelled', async () => { /* ... */ });
it('notifies the student of the cancellation', async () => { /* ... */ });
```

### 4. Tests are first-class code — with their own DSL
Names, functions and DRY apply to tests too. Extract **factories and helpers** for repeated setup — the "testing language" that evolves through refactoring and keeps the intention visible.
```ts
// bad: an object literal repeated in every test just to have a valid enrollment
const dto = { courseId: 12, studentEmail: 'student@example.com' /* ... */ };
// good: the helper becomes the DSL; you read the intention, not the setup
const dto = makeEnrollmentDto({ courseId: 12 });
```

### 5. Truly repeatable: control time and dependencies
Do not depend on `new Date()`, the network or a real database: inject or double the dependency and use fake timers for time.
```ts
// bad: depends on the real clock → passes today, fails at the turn of the day
expect(isEnrollmentWindowOpen(course)).toBe(true);
// good: time frozen and explicit
jest.useFakeTimers().setSystemTime(new Date('2026-06-15T12:00:00Z'));
expect(isEnrollmentWindowOpen(course)).toBe(true);
```

### 6. What each layer's test covers
- **Service:** every rule and every exception it throws (404, 409, 422, 403), with the repository and ports doubled.
- **Controller:** only the delegation (the right service method with the right arguments).
- **Repository:** against a real test database when the query is not trivial (filters, pagination, unique constraints).

## Checklist (quick review)

- [ ] **F**ast enough to run on every save?
- [ ] **I**ndependent (passes in any order; `beforeEach` resets state and doubles)?
- [ ] **R**epeatable (no real clock, network or production database)?
- [ ] **S**elf-validating (a boolean; no reading logs by eye)?
- [ ] Does each test cover **one concept**, with a name that describes the behaviour?
- [ ] Is the test as **clean** as the production code (no duplication, with helpers)?

## Cross-links

- `functions.md` — "one concept per test" is "do one thing" applied to tests.
- `names.md` — the `it` name is the sentence that describes the behaviour; take the same care as with any name.
- `boundaries.md` — learning tests also follow F.I.R.S.T.; and doubling **your** interface (not the library) comes from there.
- `smells.md` — "fragile test", "insufficient tests" and "duplicated setup" are smells of this piece.
- `refactoring.md` — tests as the prerequisite for refactoring safely.
