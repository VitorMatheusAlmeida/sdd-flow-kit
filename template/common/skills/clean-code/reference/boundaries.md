# Boundaries — Clean Code, ch. 8

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

The **boundary** is where your code meets what you **do not control** — third-party libraries, external APIs, the framework, the ORM. Keep that contact **in one place**: wrap the third party behind an interface **you** define and do not let its types leak into the system.

## Why it matters

- The provider optimises its API for the **general** case; you want **yours**. Using the broad interface raw spreads power and detail you do not need.
- If the third party's type **crosses** the system, swapping the library — or just upgrading it — touches every file that mentions it. Wrapped, the swap happens in one place.
- You depend on something that **changes whenever its owner wants**. Depend on what you control (your interface), not on what controls you.

## The rules (with examples in our stack)

### 1. Wrap the third party; do not leak its type
Wrap the library in an adapter of yours; the rest of the app talks to **your** interface, never to the library's type.
```ts
// bad: the gateway's type crosses the application
async chargeEnrollment(dto: ChargeEnrollmentDto): Promise<Stripe.PaymentIntent> { /* ... */ }
// good: the boundary stays inside the adapter; outside, YOUR type travels
async charge(amount: Money, card: CardToken): Promise<Payment> {
  const intent = await this.stripe.paymentIntents.create(/* ... */); // only here
  return toPayment(intent);
}
```

### 2. Define the interface YOU want (Adapter + DI)
Instead of shaping your code to their API, declare the contract your application needs and adapt the provider behind it. You gain a provider swap **and** a test double.
```ts
// the interface is yours; the provider is a detail behind it
interface PaymentGateway {
  charge(amount: Money, card: CardToken): Promise<Payment>;
}
class StripePaymentGateway implements PaymentGateway { /* adapts Stripe */ }
// NestJS: inject by token; swapping the gateway does not touch its users
```
The consumer declares the interface and the implementation adapts to it: the dependency points to the stable side, the contract.

### 3. Learning tests: learn the library in an isolated test
Write a short test that exercises the third-party API **the way you will use it**. It costs almost nothing (you had to learn the API anyway) and becomes an **alarm** when the library changes version.
```ts
// pins the behaviour you depend on; breaks if the new version changes it
it('differenceInDays truncates the fraction', () => {
  const endsAt = parseISO('2026-01-02T23:00');
  const startsAt = parseISO('2026-01-01T00:00');
  expect(differenceInDays(endsAt, startsAt)).toBe(1); // 1d23h → 1, not 2
});
```

### 4. Prisma is a boundary — only the repository and the adapters touch it
The client and the `Prisma.*` types stay in `*.repository.ts` and the adapters. The service receives the types the repository exposes (`CourseChanges`, `LessonOrder`) and never imports the client; ORM errors are not caught in the module (they go to the global filter). The HTTP response is the repository's **`select` subset**, never the whole row with relations.
```ts
// bad: the service talks to Prisma and returns the raw row
async findById(id: number) {
  return this.prisma.course.findUnique({ where: { id } });
}
// good: the repository wraps Prisma and returns only the subset
// courses.repository.ts
async findById(id: number) {
  return this.db.course.findUnique({ where: { id }, select: COURSE_SUMMARY });
}
```

## Checklist (quick review)

- [ ] Does a third party's type **cross** your public signatures? → map it to a type of yours.
- [ ] Is the library spread over **many** files, or **wrapped** in one place?
- [ ] Is there an **interface of yours** between the app and the provider (swappable, doubled in tests)?
- [ ] Is there a **learning test** pinning the behaviour you depend on?
- [ ] Do only the repository and the adapters import the Prisma client and types?
- [ ] Is the HTTP response the `select` subset, not the raw row with relations?

## Cross-links

- `error-handling.md` — the ORM error does not cross the module: the global filter answers generically.
- `objects-and-data.md` — your type at the boundary is the data structure you control.
- `clean-tests.md` — learning tests follow F.I.R.S.T. like any test.
- `design-patterns.md` — Adapter and Facade, the patterns of this piece.
