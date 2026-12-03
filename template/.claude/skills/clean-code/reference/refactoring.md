# Refactoring — changing the structure without changing the behaviour

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.
> Basis: Refactoring (Martin Fowler), ch. 1 to 4.

## Principle

Refactoring is **changing the internal structure of code to make it easier to understand and cheaper to change, without changing its observable behaviour**. It is done in **small steps**, with **the tests green at every step**, and never in the same step that adds or fixes behaviour. Without a test covering the current behaviour, there is no refactoring — there is "change it and hope".

## Why it matters

- **Design rots on its own.** Every change made "just to work" leaves the code a little harder. Without continuous cleaning, delivery speed collapses.
- **Mixing structure and behaviour hides bugs.** If structure and rule change in the same step and a test breaks, you cannot tell which one caused it.
- **A small step is a diagnosable step.** If it broke, it was the last step — and undoing it costs one step, not a day.

## The rules (with examples in our stack)

### 1. What "observable behaviour" is
What the **client of the code** sees: same inputs → same outputs and same visible effects. In the backend: the route, the status, the response body, the error message, what was written, the e-mail sent. Free to change: internal names, the split into functions, classes and files, and performance.

**Fixing a bug is not refactoring** — it changes behaviour. You can refactor to *see* the bug; the fix is another step, with another hat.

### 2. The two hats (Kent Beck)
At any moment you wear **one** hat, and you know which:

- **Adding behaviour:** you write a new test and make it pass; you touch the structure only as needed.
- **Refactoring:** you improve the structure; you do **not** write a new behaviour test and do **not** change behaviour. The existing tests stay green all the time.

Switching hats often is normal; switching **without noticing** is the source of the hard bug.

### 3. Before touching: the test that pins the current behaviour
When the code has no test, the first step is writing tests that describe what it **does today** — including what looks odd. They pass **before** any change; from then on, any red is a real regression.
```ts
// pins today's behaviour, even if it looks wrong: today a course publishes with a single lesson
it('publishes a course with a single lesson', async () => {
  repository.findById.mockResolvedValue({ id: 1, isPublished: false });
  lessonsService.countByCourse.mockResolvedValue(1);

  await service.publish(1);

  expect(repository.update).toHaveBeenCalledWith(1, { isPublished: true });
});
```
If today's behaviour is wrong, the test keeps pinning it during the refactoring. Changing the rule ("at least three lessons") is another task, with another hat, afterwards.

### 4. First make the change easy, then make the easy change
When a feature is awkward to fit, do not force it: refactor first to make room, and only then add it. This is **preparatory refactoring**.
```ts
// bad: the new rule is stacked into a method that computes and writes
async create(dto: CreateEnrollmentDto) {
  let priceCents = dto.basePriceCents;
  if (dto.couponCode) priceCents = Math.round(priceCents * 0.9);
  if (dto.isPartner) priceCents = Math.round(priceCents * 0.5); // new rule thrown in the middle
  return this.repository.create({ ...dto, priceCents });
}

// 1) refactoring hat — extract the computation; the result does not change, the tests stay green
async create(dto: CreateEnrollmentDto) {
  return this.repository.create({ ...dto, priceCents: this.computePrice(dto) });
}

private computePrice(dto: CreateEnrollmentDto) {
  return dto.couponCode ? Math.round(dto.basePriceCents * 0.9) : dto.basePriceCents;
}

// 2) adding hat — the new rule fits in one place, with a new test
private computePrice(dto: CreateEnrollmentDto) {
  const withCoupon = dto.couponCode ? Math.round(dto.basePriceCents * 0.9) : dto.basePriceCents;
  return dto.isPartner ? Math.round(withCoupon * 0.5) : withCoupon;
}
```

### 5. When to refactor — three triggers, and the rule of three
1. **Preparatory** — before a feature or a fix, to get the ground ready.
2. **Comprehension** — when you understand a piece, record the understanding in the code: rename, extract a function.
3. **Opportunistic** — clean what you touched along the way, within scope and with tests.

**Rule of three** (Don Roberts): the first time, just do it; the second time, wince; the third time, refactor. It avoids both extremes — premature abstraction and duplication already spread around.

### 6. The neighbour off the standard
When touching a file that is off the standard, **new** code is born on the standard and the neighbour's divergence becomes a **finding**, listed in the PR. Fixing the neighbour is refactoring: only with a test covering it first and only within the requested scope. A large divergence (a whole module off shape) is not cleaning along the way — it becomes a **refactoring spec**.

### 7. The planned refactoring (refactoring spec)
When the refactoring is the work itself, the plan has a fixed shape:

1. **A green baseline** — the whole suite passes before starting, and the result is recorded.
2. **A safety net** — tests that pin the current behaviour (rule 3). It is a phase that **blocks** all the others.
3. **A checkpoint** — from here on, any red is a regression.
4. **Small steps**, each task leaving the suite green.
5. **Removal of the old code** at the end, when nothing uses it any more.

The main requirement of the spec is "**observable behaviour preserved**", with the list of what counts as behaviour there (routes, responses, messages, e-mails, written data).

### 8. Refactoring or rewrite
Refactoring assumes you can test and walk in steps. When the code cannot be tested in pieces, or is so degraded that every step breaks the rest, it is a **rewrite**: the safety net goes up a level (contract tests of the routes, end-to-end tests of the flow), the new code is born next to the old one, and the switch happens at once, with the net green on both sides.

## Checklist (before and during)

- [ ] Do I know **which hat** I am wearing now — refactoring **or** adding, never both in the same step?
- [ ] Is there a test pinning the current behaviour **before** touching it — and does it pass?
- [ ] Does the change preserve **observable behaviour** (route, response, message, write, e-mail)?
- [ ] Am I in **small steps**, with the suite green at every step?
- [ ] Is the feature hard to fit? Then did I refactor first to make it easy?
- [ ] Was the neighbour's divergence listed, and fixed only within scope and with tests?
- [ ] Did a large refactoring become a spec, with a baseline, a blocking safety net and a checkpoint?
- [ ] No way to test in pieces? Then it is a rewrite, with a net at the contract level.

## Cross-links

- `clean-tests.md` — the design of the test that serves as the safety net.
- `smells.md` — the concrete smell that indicates what to refactor.
- `functions.md` — extracting a function at one level of abstraction is the most common comprehension refactoring.
- `design-and-concurrency.md` — "making the change easy" is applying the four rules of simple design.
- `design-patterns.md` — refactoring **towards** a pattern when the pain appears, not starting with it.
