# Comments — Clean Code, ch. 4

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

A comment is, at best, a **necessary evil**: it exists to make up for our failure to express intention in the code itself. Before writing one, try a **better name** or an **extracted function**. The goal is not "commenting well" — it is needing fewer comments. When one exists, it explains a **why**.

## Why it matters

- Code changes; comments do not follow. A stale comment **lies** — and the reader trusts it.
- Only code is verified (by the compiler, the tests, the run). A comment is the only "documentation" that rots without anyone noticing.
- A redundant comment is noise: it trains the eye to **skip** comments — including the few that matter.

## The mother rule: do not comment bad code — rewrite it

Almost every "explanatory" comment is a name or a function asking to be born. Pay the debt at the source, not with a caption.
```ts
// bad: the comment exists because the condition is unreadable
// active enrollment in a published course
if (e.status === 'ACTIVE' && c.isPublished) { ... }
// good: the name tells the intention; the comment disappears
if (isAttending(enrollment, course)) { ... }
```

## Comments that make code worse (delete them)

### 1. Redundant — narrates the "what"
Says what the code already says. Costs reading and adds nothing.
```ts
// bad
position++;                                   // increments the position
const totalMinutes = sumDurations(lessons);   // sums the durations
```

### 2. Commented-out code — delete it
Nobody dares to delete it because "it might be needed". **git** already keeps it — that is exactly what it is for.
```ts
// bad
// const maxLessons = 30;
const maxLessons = 40;
```

### 3. Journal / changelog / authorship
The history of who changed what and when is the job of `git log`/`git blame`, not of a block at the top of the file.
```ts
// bad
// 12/06 - Ana: adjusts the position calculation
// 03/05 - Bruno: creates the function
```

### 4. Mandated (JSDoc on everything)
Commenting every method and parameter by rule produces noise without information. Docs only where there is a contract to explain (see below).
```ts
// bad: says nothing the type does not already say
/** @param courseId the course id */
function findById(courseId: number) {}
```

### 5. Position markers
Markers, banners, "end of if", `// ====`, section separators (`// ─── Reads ───`), credits. Structure is the job of **formatting** and of a **fixed order** in the file (public before private, reads before writes), not of comments.

### 6. Misleading / stale
The worst of all: subtly false. If it cannot be kept true together with the code, it should not exist.

## The few comments that are justified

They all have one thing in common: they explain what the code **cannot** say on its own — almost always a **why**, not a **what**.

### 1. Intention / "why"
The decision behind the line — a constraint or a workaround the code does not reveal.
```ts
// Temporary negative positions: @@unique([courseId, position]) does not allow swapping two lessons directly.
...order.map(({ lessonId }, index) => this.db.lesson.update({ where: { id: lessonId }, data: { position: -(index + 1) } })),
```

### 2. Warning of consequences
Protects whoever comes next from a non-obvious trap.
```ts
// Recomputes the order of every lesson in the course — expensive. Do not call inside a loop.
await this.lessonsService.reorder(courseId, lessonIds);
```

### 3. Clarifying what you cannot change
A translation of an obscure behaviour of a third-party library or of an API you cannot rename.
```ts
// date-fns: differenceInDays truncates; +1 to include the last day of the period.
const days = differenceInDays(endsAt, startsAt) + 1;
```

### 4. TODO — explicit, traceable debt
One format: `// TODO(<axis>): <what is missing and why>`, where the axis is one of the quality axes (`names`, `functions`, `errors`, `performance`, `structure`, `tests`, `schema`). Searchable and classified. Do not let it become a dump: an old TODO is just one more lying comment.
```ts
// TODO(tests): cover the refusal of an already published course before touching publish.
```

### 5. Public API docs
JSDoc on the **public contract** of a package or library that others consume (and whose code they do not read). In application code, prefer the name; an HTTP route is documented by OpenAPI.

## Checklist (quick review)

- [ ] Does the comment narrate the **"what"**? → delete it; the code already says it.
- [ ] Can it be replaced by a **better name** or an **extracted function**? → do that.
- [ ] Is it **commented-out code**, **changelog/authorship** or a **separator**? → delete it.
- [ ] If it stays, does it explain a **why** (intention, warning, public contract)?
- [ ] Is the TODO in the `TODO(<axis>): <what is missing>` format?
- [ ] Is it still **true** about the code next to it?

## Cross-links

- `names.md` — the first alternative to a comment is a name that reveals intention.
- `functions.md` — extracting a well-named function often deletes the comment that explained the block.
- `formatting.md` — blank lines and a fixed order group better than a banner.
- `smells.md` — "redundant comment", "commented-out code" and "obsolete comment" are smells of the **C** family.
