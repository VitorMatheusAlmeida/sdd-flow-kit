# Simple design and concurrency — Clean Code, ch. 11-13

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.
> Condenses three chapters: Systems (11), Emergence (12) and Concurrency (13).

## Principle

Three ideas that let design **emerge** instead of being guessed: **simple design** (Kent Beck's 4 rules), **separating construction from use** (assembling the system is a concern apart from what it does) and treating **concurrency** as an **isolated** design decision, not a detail scattered around.

## Why it matters

- You do not need to guess the right design up front: if it runs the tests, removes duplication and expresses intention, a good design **emerges** from continuous refactoring.
- Mixing "how I build the objects" with "what they do" couples startup and business rules — and kills testability (you cannot inject a double).
- Scattered concurrency produces bugs that "do not reproduce" and are therefore dismissed as one-offs. Isolated, it is containable and testable.

## The rules (with examples in our stack)

### 1. Simple design: the 4 rules, in this order (Kent Beck)
1. **Runs all the tests** — a verifiable design pulls towards small classes and low coupling.
2. **No duplication** — the number-one enemy of clean design; refactor to a single place.
3. **Expresses intention** — names, small functions, tests as documentation.
4. **Minimal classes and methods** — do not take rules 2 and 3 to the point of bloat; it has the **lowest** priority.

The order **is** the priority: first make it pass, then clean it (duplication → expressiveness).

### 2. Separate construction from use (DI, not `new` in the middle of a rule)
Assembling dependencies is a concern apart from the logic. In NestJS the container injects; the class only receives and uses.
```ts
// bad: lazy init mixes construction with use and prevents injecting a test double
get mailer() { return (this.cachedMailer ??= new SmtpMailer(env.SMTP_URL)); }
// good: receives it ready; the module does the wiring, the test injects a double
constructor(private readonly mailer: Mailer) {}
```
Cross-cutting concerns (logging, transactions, authentication) → NestJS interceptors and guards, not scattered through the rule.

### 3. Concurrency in Node is a race on STATE, not on memory
JS is single-threaded with an event loop: there is no memory shared between threads as in Java. The danger is **external state** — two requests reading, modifying and writing the same row. The critical section lives in the **repository**: an **atomic operation** in the database, a **transaction**, or a **constraint** the database guarantees.
```ts
// bad (in the repository, assuming a seatsLeft column): read-modify-write → the 2nd request overwrites the 1st
const course = await this.db.course.findUnique({ where: { id }, select: { seatsLeft: true } });
await this.db.course.update({ where: { id }, data: { seatsLeft: course.seatsLeft - 1 } });
// good: atomic in the database — no window between reading and writing
await this.db.course.update({ where: { id }, data: { seatsLeft: { decrement: 1 } } });
```
A prior check in the service (the look-before that gives the concept's sentence) is **not** protection against a race: the database constraint is. Keep the little concurrency code **separate** (SRP) and prefer **immutable data and copies** to shared state.

## Checklist (quick review)

- [ ] Do the **tests pass**, and is the code testable (a verifiable design)?
- [ ] **Zero duplication** of logic (one concept, one place)?
- [ ] Does the code **express intention** (names, small functions)?
- [ ] No **extra classes or methods** just for dogma?
- [ ] Are dependencies **injected**, not built in the middle of the rule?
- [ ] Is every **read-modify-write** of shared state atomic, in a transaction or guaranteed by a database constraint?

## Cross-links

- `functions.md` / `names.md` — "no duplication" and "expressive" are those pieces applied to the whole design.
- `classes.md` — "runs the tests" pushes towards SRP and dependency injection.
- `clean-tests.md` — rule number one of simple design depends on clean tests.
- `smells.md` — duplication and speculative code are smells of this piece.
- `design-patterns.md` — "minimal classes" = do not introduce a pattern without a real problem.
