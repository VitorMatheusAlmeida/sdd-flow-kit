# Objects vs data structures — Clean Code, ch. 6

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

Objects and data structures are **opposites**. An **object** hides its data and exposes behaviour (`price.applyDiscount()`); a **data structure** exposes its data and has almost no behaviour (`{ id, title, isPublished }`). Pick a side **on purpose** — the middle ground (a hybrid) brings the disadvantages of both.

## Why it matters — the anti-symmetry

- **Data structures + functions** (procedural): adding a new behaviour is just adding a function; but changing the *shape* of the data forces changes in every function.
- **Objects**: adding a new type is just adding a class; but adding a new behaviour forces changes in every class.
- Neither side is "right" — the right one makes **the change along the axis that varies most** cheap. Choosing by habit is the mistake.
- **In our stack this is mostly decided already:** what the repository returns, the DTOs and the React props are **data structures**; services and components are the **functions** that operate on them. It is mostly procedural — and that is fine. Just know the cost: business rules live in the services, and changing the shape of a structure is the expensive change.

## The rules (with examples in our stack)

### 1. Hide the shape; expose the essence
Data abstraction is **not** putting a getter and setter in front of each field — it is exposing the data by its *essence* and hiding the representation (cents, index, flag).
```ts
// bad: leaks the representation — the reader must know it is cents
class CoursePrice { public amountInCents: number; }
// good: exposes the essence; the unit is an internal detail
class CoursePrice {
  private amountInCents: number;
  amount(): Money { /* converts internally */ }
  isFree(): boolean { return this.amountInCents === 0; }
}
```

### 2. Do not build hybrids
Decide: either a **data structure** (no method with a rule) or an **object** (private data). A hybrid — public data **and** behaviour with a rule — leaves the invariant open to bypass.
```ts
// bad (hybrid): status is public AND there is a rule that should control it
class Enrollment {
  public status: 'ACTIVE' | 'CANCELLED';
  cancel() { if (this.status === 'ACTIVE') this.status = 'CANCELLED'; }
}
enrollment.status = 'CANCELLED'; // bypassed cancel(): the rule is worthless
```
In our stack the way out is usually the pure data structure, with the rule in the service (`assertIsActive`) and the write in the repository (`cancel`).

### 3. Law of Demeter: talk to friends, not to strangers
A method should only talk to its own class, to what it **creates**, to its **arguments** and to its **fields** — not to what those calls *return*.
```ts
// bad: train wreck — navigates the inside of other objects
const email = enrollment.getCourse().getInstructor().getEmail();
// good: tell the object what to do; it knows its own data (Tell, Don't Ask)
await notifier.notifyInstructor(enrollment.courseId, message);
```

### 4. Caveat: data structures may chain
Demeter is about **objects** (hidden behaviour). A **data structure** — the detail a service assembles (`{ ...course, lessons }`) — hides nothing, so `courseDetail.lessons[0].title` is just navigation and does **not** break the law. The warning sign is not the `.`, it is a **deep, repeated** `?.`: it reveals coupling to the internal shape — isolate it in a selector.
```ts
// ok: navigating data (a structure, no behaviour)
const firstLessonTitle = courseDetail.lessons[0].title;
// smell: deep optional chaining scattered around couples the whole screen to the shape
const title = data?.course?.lessons?.[0]?.title ?? '—'; // isolate it in a reusable selector
```
Navigating data is different from **fetching** data: a structure that is navigated is assembled by whoever owns each part, not by reaching into another owner's storage.

## Checklist (quick review)

- [ ] Does the class **hide the representation**, or did it just put getters and setters in front of the variables?
- [ ] Is this an **object** (private data + behaviour) **or** a **data structure** (data, no rule) — and not a **hybrid**?
- [ ] Is there a **train wreck** over objects with behaviour? → ask the object, do not navigate to its data.
- [ ] If the chain is over a **data structure**, fine — but is a deep, repeated `?.` coupling the code to the shape?
- [ ] Can a business **invariant** be bypassed through a public field? → close the access or move the rule.

## Cross-links

- `functions.md` — *Tell, Don't Ask* pushes logic into the owner of the data; the function still does one thing.
- `names.md` — hiding the representation starts by naming the essence (`amount`), not the shape (a public `amountInCents`).
- `boundaries.md` — the same idea at the edge of the system: wrap what comes from outside.
- `smells.md` — *Feature Envy* and *train wreck* are the smells of this piece.
