# Meaningful names — Clean Code, ch. 2

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

A name should answer three questions on its own: **why it exists, what it does and how it is used.** If a name needs a comment to be understood, the name failed — improve the name instead of adding the comment.

## Why it matters

- You read a name dozens of times for each time you write it; it is the interface that costs the most.
- A bad name forces "mental translation" (what was `d` again?) and breeds bugs through ambiguity.
- A good name is the only "comment" that never goes stale.

## The rules (with examples in our stack)

### 1. Reveal the intention
The name carries the intention; type and value are detail.
```ts
// bad
const d = differenceInDays(today, e.createdAt);   // d of what?
// good
const daysSinceEnrollment = differenceInDays(today, enrollment.createdAt);
```

### 2. Avoid disinformation
Do not give false clues: do not call something `...List` when it is not a list; avoid names that are almost identical.
```ts
// bad: it is a Map, and "List" lies
const lessonList: Map<number, Lesson> = ...;
// good
const lessonsById: Map<number, Lesson> = ...;
```

### 3. Make meaningful distinctions
Avoid noise (`Info`, `Data`, `Object`) and series (`a1`, `a2`): a difference in the name must mean a real difference.
```ts
// bad: what is the difference between them?
findCourse(); findCourseInfo(); findCourseData();
// good: each name is a different question
findById(id);   // lean read, existence guard
findOne(id);    // detail, with the lessons
```

### 4. Use searchable names (and kill the magic number)
A name you can search for (`grep`), and a named constant instead of a loose literal.
```ts
// bad
if (lessonCount > 40) { ... }   // 40 = ? and grep brings false positives
// good
const MAX_LESSONS_PER_COURSE = 40;
if (lessonCount > MAX_LESSONS_PER_COURSE) { ... }
```
A short scope tolerates a short name (`i` in a trivial loop); a long scope asks for a long, searchable name.

### 5. A class is a noun; a method is a verb
```ts
// bad
class PublishCourse {}   // a class is not an action
course.details();        // a method is not a thing
// good
class CoursesService {
  publish(id: number) {}
}
```
In the front: a React component = a noun (`LessonList`); a handler = a verb (`handleSubmit`, `onConfirm`).

### 6. One word per concept — and one language
Pick one verb per idea and keep it across the whole project. Mixing `fetch`/`get`/`retrieve` makes the reader look for a difference that does not exist. A fixed read vocabulary works well: `findAll` (list), `findOne` (detail), `findById` (lean read used as an existence guard).
```ts
// bad
fetchCourse(); getLesson(); retrieveEnrollment();
// good
findById(); findOne(); findAll();
```
It applies to **language** too: identifiers (variable, function, class, file, folder, column) in **English**; what the user reads (message, label, API documentation text) in the **product language**. The rule is per layer, never word by word: `daysSinceEnrollment`, never `diasDesdeEnrollment`.

### 7. Do not pun
The same word cannot mean two things. If `add` inserts in one place (`addLesson`) and sums in another, the second gets another verb (`sumDurations`).

### 8. Give context — without excess
Loose variables gain meaning grouped in a type; but do not prefix everything with the module name.
```ts
// bad: loose courseId and position do not shout "the lesson's place in the course"
function moveLesson(lessonId: number, courseId: number, position: number) {}
// good: the type gives the context
function moveLesson(lessonId: number, target: LessonSlot) {}   // target.courseId, target.position
// excess (gratuitous context): lsnTitle, lsnPosition… ← the prefix adds nothing
```

### 9. Prefixes that state the effect
Private helpers say whether they can stop the flow: `assert*` throws when a condition fails (`assertIsActive`), `compute*` only calculates and returns (`computeNextPosition`). The reader knows the effect without opening the function.

## Checklist (quick review)

- [ ] Does the name state the **intention** without a comment?
- [ ] Can you **pronounce** it in a conversation? (`genymdhms` cannot)
- [ ] Can you **search** for it without drowning in false positives?
- [ ] A **noun** for a class/variable/component, a **verb** for a function/handler?
- [ ] Does the **same word** mean the **same concept** across the project (one read verb)?
- [ ] Identifiers in **English**, user text in the **product language**?
- [ ] Do the distinctions carry meaning (no `Info`/`Data`/`1`/`2`)?
- [ ] Has every **magic number/string** become a named constant?

## Cross-links

- `functions.md` — a small function with one task is much easier to name.
- `comments.md` — the best way to delete a comment is to improve the name.
- `smells.md` — the **N** family of smells (names) connects to these rules.
