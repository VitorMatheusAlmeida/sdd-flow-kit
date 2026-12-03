# Functions — Clean Code, ch. 3

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

A function should be **small**, do **one thing** and do it at **one level of abstraction**. You should read a function top to bottom like a paragraph: each line tells the next, and the details stay one level below, in the functions it calls.

## Why it matters

- A small function with one purpose is easy to **name**, **test** and **change** without fear of side effects.
- "Doing one thing" is what allows reuse and composition; a function that does three things serves one case only.
- Mixing levels of abstraction (business rule + text formatting + query) forces the reader to change gear on every line — that is where bugs hide.

## The rules (with examples in our stack)

### 1. Small — and then smaller
`if`/`else`/`while` blocks should be **one line**: a call to a well-named function. That keeps the function short and names the block.
```ts
// bad: the body of the if is a whole paragraph
if (!course.isPublished) {
  const lessonCount = await this.lessonsService.countByCourse(course.id);
  if (lessonCount > 0) { /* ...10 more lines... */ }
}
// good: the block becomes a call that reads
if (!course.isPublished) {
  await this.publish(course.id);
}
```

### 2. Do one thing
A function does one thing when everything in it is **one level below** its name. If you can extract another function with a name that is not just a restatement of the implementation, it did more than one thing.
```ts
// bad: computes the position and writes, with the detail of the computation in the middle
async create(courseId: number, dto: CreateLessonDto) {
  const lessons = await this.repository.findAll(courseId);
  const lastPosition = lessons.reduce((max, lesson) => Math.max(max, lesson.position), 0);
  return this.repository.create({ ...dto, courseId, position: lastPosition + 1 });
}
// good: each level delegates to the next
async create(courseId: number, dto: CreateLessonDto) {
  const position = await this.computeNextPosition(courseId);
  return this.repository.create({ ...dto, courseId, position });
}
```

### 3. One level of abstraction per function
Do not mix policy (a business rule) with detail (formatting, querying, string handling) in the same function. It is the most common symptom of "does more than one thing".
```ts
// bad: rule + presentation detail together
function describeCourse(lessons: Lesson[]) {
  const totalMinutes = lessons.reduce((sum, lesson) => sum + lesson.durationMinutes, 0);
  return `${Math.floor(totalMinutes / 60)}h${totalMinutes % 60}min`;
}
// good: the rule stays at one level; the formatting, at the one below
function describeCourse(lessons: Lesson[]) {
  const totalMinutes = sumDurations(lessons);
  return formatDuration(totalMinutes);
}
```

### 4. Few arguments (0 is ideal; 3+ asks for an object)
Each argument is one more thing to read and test. Above two, **group them in an object** — which often already exists in the domain.
```ts
// bad: 4 positional arguments; easy to swap the order
function scheduleLesson(lessonId: number, startsAt: Date, endsAt: Date, roomId: number) {}
// good: the object names each field and becomes a concept
function scheduleLesson(lessonId: number, slot: TimeSlot) {}
```
In NestJS this is already natural: a **DTO** is the "argument object". In React, prefer `props`/a `config` to a long list of positional parameters.

### 5. No flag arguments (a boolean that changes behaviour)
A boolean that picks between two paths shouts that the function does **two** things. Split it into two functions.
```ts
// bad
renderLesson(lesson, true);   // true = ...? the reader has to open the function
// good: the name says which behaviour
renderLessonSummary(lesson);
renderLessonDetail(lesson);
```

### 6. No hidden side effects
The function does **what its name promises and nothing else**. A query that also sends an e-mail lies about what it does — and couples things that should be independent.
```ts
// bad: the name says "check", but it also sends an e-mail
async isEnrolled(courseId: number, studentEmail: string) {
  const isEnrolled = await this.repository.existsForStudent(courseId, studentEmail);
  if (isEnrolled) await this.mailer.sendReminder(studentEmail); // hidden effect
  return isEnrolled;
}
// good: each thing explicit in the caller
if (await this.isEnrolled(courseId, studentEmail)) {
  await this.sendReminder(studentEmail);
}
```

### 7. Command or query — never both (CQS)
A function either **does** something (changes state) or **answers** something (returns data), not both. Mixing leads to ambiguous calls such as `if (await tryCancel(...))`.
```ts
// bad: changes and answers at the same time
if (await this.tryCancel(id)) { ... }   // "if it cancelled"? "if it was already cancelled"?
// good: separate the question from the action
const enrollment = await this.findById(id);
this.assertIsActive(enrollment);
await this.repository.cancel(id);
```

### 8. Exceptions instead of error codes
Returning an error code forces the caller to handle it on the spot and nests `if`s. An exception separates the happy path from the handling. (Detail in `error-handling.md`.)
```ts
// bad
const result = await this.cancel(id);
if (result === CancelResult.NotFound) { ... }
// good: cancel throws 404 or 422; the caller follows the happy path
await this.cancel(id);
```

### 9. Do not repeat yourself (DRY)
Duplicated logic is one more place to forget to fix the bug. Extract it into a named function — the cheapest refactoring with the highest return.

## Checklist (quick review)

- [ ] Can you read the whole function **at once**, without scrolling much?
- [ ] Does it do **one thing**? (Can I extract another function with a name that is not just the implementation restated?)
- [ ] Are all lines at the **same level of abstraction** (no rule + detail mix)?
- [ ] Does it have **3 or fewer arguments**? Is none of them a **boolean flag**?
- [ ] Does the name promise everything it does (**no hidden side effect**)?
- [ ] Is it a **command or a query**, not both?
- [ ] Does it use **exceptions** instead of returning error codes?

## Cross-links

- `names.md` — a small function with one task is much easier to name; a function name is a verb; `assert*` and `compute*` say whether it can stop the flow.
- `comments.md` — extracting a well-named function often deletes the comment that explained the block.
- `error-handling.md` — "exceptions, not error codes" in depth; error handling is also "one thing".
- `smells.md` — long function, long argument list and duplicated code are smells of the **F/G** families.
- `refactoring.md` — the mechanics of *Extract Function* in safe steps.
