# Design patterns — when to use one, and when the simple solution wins

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

A pattern is a **named solution** to a recurring design problem, in a context. It gives **vocabulary** ("this is an Adapter") and reuses a tested structure — and it only comes in when the **problem is real and present** and the simple alternative does not solve it.

## Why it matters

- Each pattern adds indirection: one more hop to read, one more file to debug. It only pays off if it buys a flexibility that will actually be used.
- A pattern for a hypothetical pain is *Speculative Generality*, the smell of designing for a future that never came.
- In TypeScript, much of what needed a class hierarchy in Java becomes **a function, a `Record` of functions, a union type or composition**. The pattern is the same; the form is smaller.
- In NestJS, several patterns come ready-made (dependency injection, single provider, decorator, `useFactory`). Reimplementing them by hand is waste.

## The rules (with examples in our stack)

### 1. The golden rule: four questions before any pattern
1. **Is there a real, present problem?** No pain, no pattern.
2. **Does the simple alternative solve it?** Function, `Record`, union type, composition — always compare.
3. **Which principle does it serve?** Almost all of them realise "open for extension, closed for modification" or "depend on the abstraction". A pattern is a means, not an end.
4. **Does the indirection pay off?** Only if the flexibility it buys will be used.

When the pain appears in existing code, **refactor towards the pattern** in safe steps, instead of starting with it.

### 2. Where patterns already appear in our stack

| Pattern | Problem it solves | In a NestJS + Prisma app |
|---|---|---|
| **Adapter** | what exists does not have the interface I need | a `CourseCatalogDbAdapter` implementing an interface the enrollments code declared; a `KeyvCacheStore` adapting `cache-manager` to a `CacheStore` interface |
| **Facade** | a complex subsystem behind a simple entry point | `CacheStore`: Redis, Keyv, single-flight and TTL behind `getOrLoad` and `invalidate` |
| **Strategy** | the same `switch` by type repeated in several places | a `Record` of functions by type (rule 3) |
| **Decorator** | adding behaviour without touching the code | Nest decorators and interceptors (`@UseGuards`, an interceptor that applies `no-store`) |
| **Factory** | creation that depends on configuration or context | `useFactory` of `CacheModule.registerAsync`; `makeEnrollmentDto` in tests |
| **Builder** | an object with many optional parts | test data built step by step; rare in production code |
| **Singleton** | one instance only | every Nest provider is already a singleton by default — never a hand-written `static instance` |

The vocabulary is worth more than the implementation: saying "the owner's adapter" in a review already explains where the data comes from and who maintains it.

### 3. Strategy in TypeScript: a `Record`, not a hierarchy
```ts
// bad: the same switch in three places (price, description, invoice)
function computePrice(course: PricedCourse) {
  switch (course.pricing) {
    case 'FREE': return 0;
    case 'FIXED': return course.priceCents;
    case 'PER_LESSON': return course.lessonCount * course.lessonPriceCents;
  }
}
// good: one strategy per type, in one place; a new type = one line, and the compiler demands it
const PRICE_BY_PRICING: Record<PricingType, (course: PricedCourse) => number> = {
  FREE: () => 0,
  FIXED: (course) => course.priceCents,
  PER_LESSON: (course) => course.lessonCount * course.lessonPriceCents,
};

const price = PRICE_BY_PRICING[course.pricing](course);
```
A single `switch`, in a single place, is not a smell: leave it. The signal for Strategy is the **same** `switch` appearing again (the rule of three).

### 4. When NOT to use one
- **An interface with one implementation** that will not get another: indirection without a swap. The exception is the boundary with a third party (Redis, e-mail, payment gateway), where the interface protects against a provider swap and allows a test double.
- **A class hierarchy for two cases:** a condition solves it.
- **Abstract Factory for a single family**, **Builder for three fields**, **a hand-written Singleton** in a container that already injects: complexity without the problem that justifies it.
- **A pattern "for the future":** the future asks for a refactoring when it arrives; the anticipated pattern usually gets the direction wrong.

## Checklist (quick review)

- [ ] Does the pattern solve a **present** problem, with a pain you can point to in the code?
- [ ] Was the simple alternative (function, `Record`, union type, composition) compared and did it lose?
- [ ] Does the added indirection buy a flexibility that will be used?
- [ ] Does the pattern avoid reimplementing what Nest already gives (DI, single provider, decorator, `useFactory`)?
- [ ] Does an interface with a single implementation exist only because it is a boundary with a third party?
- [ ] Does the pattern's name appear where it helps understanding (`…Adapter`), not as decoration?

## Cross-links

- `boundaries.md` — Adapter at the boundary with a third party; the interface is yours.
- `smells.md` — G23 (a `switch` repeated by type) is the trigger for Strategy.
- `design-and-concurrency.md` — "minimal classes": the lowest-priority rule of simple design, and the one that holds back excess patterns.
- `classes.md` — depend on an injected abstraction, not a concrete class.
- `refactoring.md` — refactoring towards the pattern in safe steps, when the pain appears.
