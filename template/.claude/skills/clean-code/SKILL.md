---
name: clean-code
description: Use whenever writing, changing, reviewing or refactoring code (TypeScript, NestJS, React, Prisma) — for names, size and focus of functions, comments, formatting, error and null handling, boundaries with third-party libraries, clean tests, classes and code smells. Also use for object design and design patterns — "which pattern fits here?", Adapter, Facade, Strategy, Decorator, Factory, Builder, Singleton — and to decide when NOT to use a pattern. Use when planning or choosing a new library or dependency (e.g. axios × native fetch), or an extra layer or abstraction. Principles of Clean Code (Robert C. Martin) and of the GoF patterns.
---

# Clean Code — the internal quality of code

**Premise:** code is read far more than it is written. Optimise for whoever reads it next (including you in three months). Every change leaves the code **cleaner than it was** (the boy scout rule).

## The ruler is this skill, not the surrounding code

The standard for names, functions, errors, comments and tests comes from here — **never** from the neighbouring file. Existing code off the standard is **measured**, not imitated: "the rest of the file does it this way" does not justify repeating a bad name, a propagated `null` or a function that does three things.

When touching code off the standard:

1. **New** code is born on the standard.
2. What is off the standard around it becomes a **finding**, listed in the answer or in the PR.
3. Fixing the neighbour is refactoring: only with a test covering the behaviour first (`reference/refactoring.md`), and only within the requested scope.

**Scope:** inside the function and the class — name, size, comment, formatting, error, test, object design. How modules, folders and layers are arranged is outside this skill.

**Language:** identifiers in **English**; text the user reads in the **product language**; comments in the team's language. Every example uses one fictional domain, **courses, lessons and enrollments**, served by a NestJS + Prisma API and consumed by a React client; the product is in pt-BR, so user-facing strings in the examples are in Portuguese.

## Mental model

- **A good name > a comment.** If it needs a comment to be understood, first try a better name or a better function.
- **A function = one verb, one level.** It does one thing, at one level of abstraction; it delegates the rest.
- **An error is flow, not a return code.** Exceptions, and error paths separate from the happy path.
- **A dirty test is worse than no test.** A bad test locks change instead of enabling it.
- **The platform before the package.** The language, the framework and what is already installed come before a new dependency — and the question is asked at planning time.
- Internal quality is not perfectionism: it is what keeps the cost of change low.

## Reference map

Load the piece for the topic:

| Topic | File |
|---|---|
| Naming variables, functions, classes; language | `reference/names.md` |
| Size, focus and arguments of functions | `reference/functions.md` |
| When (not) to comment; commented-out code; TODO | `reference/comments.md` |
| Vertical layout, file size, Prettier | `reference/formatting.md` |
| Object vs data structure; Law of Demeter | `reference/objects-and-data.md` |
| Exceptions, `null`, messages, database errors | `reference/error-handling.md` |
| Wrapping third parties; Adapter; learning tests; Prisma | `reference/boundaries.md` |
| Clean tests: F.I.R.S.T., one concept, AAA | `reference/clean-tests.md` |
| Small classes: SRP, cohesion, isolating change | `reference/classes.md` |
| Simple design (4 rules), DI, concurrency | `reference/design-and-concurrency.md` |
| Design patterns: where they already appear, Strategy in TS, when not to use one | `reference/design-patterns.md` |
| A new dependency or extra complexity: platform, framework, what already exists | `reference/complexity-and-dependencies.md` |
| Smells and heuristics (chapter 17 index) | `reference/smells.md` |
| Refactoring: two hats, safety net, small steps, refactoring spec, rewrite | `reference/refactoring.md` |

## How to apply it in a review

For each finding: **where · which rule · why · how** (the minimal refactoring), without rewriting everything. Cite the piece and the rule (`functions.md`, rule 5). Separate what blocks the merge (a bug, a swallowed error, a test that does not test) from what is a preference (a name that could be better).
