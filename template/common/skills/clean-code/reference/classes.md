# Classes — Clean Code, ch. 10

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

A class should be **small** — and size is measured in **responsibilities**, not lines. It has **one reason to change** (SRP) and is **cohesive**: few fields, and the methods actually use them.

## Why it matters

- A class with several responsibilities changes for several reasons; each change risks breaking the other responsibilities living with it.
- A huge class is the "drawer where everything goes": finding and changing something means sweeping through what is unrelated. Many small, labelled classes are easier to navigate, not harder.
- Low cohesion (methods that share no fields) is the sign of **two classes** disguised as one.

## The rules (with examples in our stack)

### 1. Small = one responsibility (and the name gives it away)
If you cannot name the class without "Manager/Processor/Util" or without "and/or", it does too much. Test: describe it in ~25 words without "if/and/or".
```ts
// bad: the name already confesses the pile-up
class CourseManager {
  publish() {} enroll() {} sendWelcomeEmail() {} exportReport() {}
}
// good: each reason to change in its own class
class CoursesService { publish() {} }       // the course's rules
class EnrollmentsService { create() {} }    // the enrollment's rules
class CourseReportsService { export() {} }  // the report
```
Splitting a class also means deciding **where it lives**: the second class goes to its own place, not into the same folder as a sibling that does something else.

### 2. SRP: one, and only one, reason to change
Separate what changes for different reasons. In NestJS: a **thin controller** (HTTP only), a **service** with the rule, a **repository** with data access.
```ts
// bad: the controller decides a business rule, speaks HTTP and queries the database
@Post()
async create(@Body() dto: CreateEnrollmentDto) {
  const existing = await this.db.enrollment.findUnique(/* ... */);
  if (existing) throw new ConflictException('This student is already enrolled in this course');
  return this.db.enrollment.create({ data: dto });
}
// good: the controller only delegates; the rule lives in the service, the access in the repository
@Post()
async create(@Body() dto: CreateEnrollmentDto) {
  return this.service.create(dto);
}
```

### 3. Cohesion: few fields, and the methods use them
If a group of methods touches no field the others use, the class is probably two.
```ts
// smell: 'mailer' is used by one method only; the rest operate on 'repository'
class EnrollmentsService {
  constructor(private readonly repository: EnrollmentsRepository, private readonly mailer: Mailer) {}
  create() { /* uses repository */ }
  cancel() { /* uses repository */ }
  sendReminder() { /* uses only mailer — probably belongs elsewhere */ }
}
```

### 4. Isolate from change: depend on an abstraction, not a concrete class
A field typed by an **interface of yours**, injected — not the concrete class instantiated with `new`. Structure it so that adding behaviour means **extending**, not **modifying**.
```ts
// bad: tied to the concrete class → hard to test and swap
class EnrollmentCheckout { private gateway = new StripePaymentGateway(API_KEY); }
// good: depends on the abstraction; the concrete class comes in by injection
class EnrollmentCheckout { constructor(private readonly gateway: PaymentGateway) {} }
```

## Checklist (quick review)

- [ ] Can you **name** the class without "Manager/Processor/Util" and describe it in ~25 words without "and/or"?
- [ ] Does it have **one reason to change**?
- [ ] Do the methods **share** the fields (cohesion), or is there a group living in isolation?
- [ ] Is the **controller** thin (HTTP), the **rule** in the service and **data access** in the repository?
- [ ] Are the fields **injected abstractions**, not concrete classes created with `new`?

## Cross-links

- `functions.md` — a small class is made of small functions; the stepdown rule applies inside the class.
- `objects-and-data.md` — a cohesive class hides data and exposes behaviour (an "object", not a bag of data).
- `boundaries.md` — depending on an abstraction starts by wrapping the third party behind **your** interface.
- `smells.md` — "large class", "generic name" and "low cohesion" are smells of this piece.
