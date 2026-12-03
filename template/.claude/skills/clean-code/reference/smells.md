# Heuristics and smells — Clean Code, ch. 17

> A piece of the `clean-code` skill. This is the **index** piece: each smell points to the piece that treats it. Adapted format — a navigable checklist, not a single topic.

## Principle

A **smell** (*code smell*) is a symptom you can locate on the surface of the code that reveals a deeper problem. It is not the disease — it is the clue. The value of **naming** the smell is that each name points to a specific **refactoring**.

## Why it matters

- "It's bad" is not actionable; "this is *Feature Envy*" is — the name connects the symptom to the cure.
- In a review, sweeping a list of known smells finds more than rereading in the dark.
- It is the **bridge** between Clean Code (recognising the smell) and Fowler's Refactoring (the mechanics of fixing it in safe steps).

## The map of smells (Martin's families)

Each line: **smell** — symptom → where to treat it.

### C — Comments → `comments.md`
Commented-out code (C5); redundant (C3), obsolete (C2) or poorly written (C4) comment.

### F — Functions → `functions.md`
Too many arguments (F1); output argument (F2); flag argument (F3); dead function (F4).

### N — Names → `names.md`
Non-descriptive (N1) or ambiguous (N4) name; name at the wrong level of abstraction (N2); encodings/Hungarian notation (N6); mixed languages in one identifier.

### T — Tests → `clean-tests.md`
Insufficient tests (T1); untested boundary conditions (T5); slow test (T9); an ignored test is an open question (T4).

### E — Environment
Build (E1) and tests (E2) should run with **one command** each.

### G — General (the highest return)
- **G5 Duplication** — smell number one; the same logic in two places → extract it into one. (`functions.md`)
- **G14 Feature Envy** — code touches **another** owner's data more than its own → move it to the owner of the data. (`objects-and-data.md`)
- **G36 Transitive navigation** — a train wreck `a.b().c().d()` over objects → Law of Demeter. (`objects-and-data.md`)
- **G23 Prefer polymorphism to if/else** — a `switch` repeated by type → Strategy/State. (`design-patterns.md`)
- **G28 Encapsulate conditionals** — `if (isAttending(enrollment, course))` instead of the raw condition; and avoid negatives (G29).
- **G30/G34 One thing, one level** — a function that does several things or mixes abstractions. (`functions.md`)
- **G6/G17 Abstraction or responsibility in the wrong place** — code where it does not belong. (`classes.md`)
- **G9/G12 Dead code and clutter** — delete it; git keeps it.
- **G10 Vertical separation** — declare the variable close to its use. (`formatting.md`)
- **G16/G19 Obscured intent** — use an explanatory variable or method. (`names.md`)
- **G25 Magic number** — replace it with a named constant. (`names.md`)

The most didactic example — **G14 Feature Envy**, in our stack:
```ts
// smell: the enrollments code computes over data that belongs to the lessons
const lessons = await this.lessonsDirectory.findAll(courseId);
const totalMinutes = lessons.reduce((sum, lesson) => sum + lesson.durationMinutes, 0);
// cure: the owner of the data answers the question
const totalMinutes = await this.lessonsDirectory.totalDuration(courseId);
```

## Checklist (the highest return in a review)

- [ ] **Duplication** (G5) — did the repeated logic become a single function or abstraction?
- [ ] **Long function / does several things** (F, G30)?
- [ ] **Feature Envy / train wreck** (G14, G36) — is the behaviour close to the data and its owner?
- [ ] **Complex conditional** (G28) — can it be named in a method (`isAttending()`)?
- [ ] **Magic number/string** (G25) — did it become a constant?
- [ ] **Dead/commented-out code** (G9, C5) — deleted?
- [ ] **Obscure name** (N1, G16) — does it reveal intention?

## Cross-links

- The pieces cited in each family: `names`, `functions`, `comments`, `formatting`, `objects-and-data`, `classes`, `clean-tests`.
- `refactoring.md` — the mechanics of fixing each smell in safe steps.
- `design-patterns.md` — G23 (polymorphism instead of `switch`) and when **not** to use a pattern.
