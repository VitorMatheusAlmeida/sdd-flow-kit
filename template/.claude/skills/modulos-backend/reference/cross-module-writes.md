# Cross-module writes — one transaction, one owner

## 1. Principle

The **transaction is the consistency boundary**, and it never crosses a module: each transaction writes the tables of **one** owner, inside that owner's repository. What crosses modules is a **question** (a read through the port), a **whole command** handed to the table's owner, or a **consequence** after the commit. When a use case seems to require two owners writing together, the boundary or the flow is wrong, and that is what gets redesigned.

The seven rules:

1. **One transaction, one owner.** The transaction lives in the owner's repository, in a method named for its purpose (`module-anatomy.md`). There is never a `tx` in a service, port or adapter signature. A parent and a submodule also each have their own.

   Inside the owner, the transaction changes **one aggregate**. More than one aggregate of the same module in the same transaction only when an invariant crosses the two, written in a `// invariant: <rule>` comment above the repository method and in the documentation. Without a written invariant, the second aggregate is a consequence (rule 4).
2. **One request, one outcome.** The normal case is one owner writing per request. When the request chains transactions of different owners (the parent that orchestrates the child, the command to another module):
   - **every business refusal** is checked **before the first write**;
   - each step leaves a valid, recoverable state;
   - a later step only fails because of infrastructure or a race, and repeating the request resumes from where it stopped (idempotent).

   If a later step can be refused by a business rule (an email already in use, a spot that ran out), it does not stay in the same request: it becomes its own **stage** (rule 5).

   An **external, irreversible** step (a charge, issuing an invoice, a call to another system that cannot be undone) is the **pivot**, and the order is the saga's:
   - before the pivot, only **compensable** steps, each with its compensation written (undo the reservation);
   - the pivot, once;
   - after the pivot, only **retryable** steps: idempotent, they eventually succeed and are never refused.

   If the pivot fails, the compensations run in reverse order. After it, nothing is undone: what fails is retried.
3. **Rule owner × table owner.** When whoever knows the rule is not whoever holds the table, the rule owner validates (reading through the port) and sends the **whole command** to the table owner, through the port the table owner declared. The table owner writes in a transaction of its own.
4. **Consequence after the commit.** Notification, email, link, invitation and recalculation happen after the write is confirmed, idempotently. A consequence whose loss is tolerable, or that has a recovery path (resend from the screen, a new attempt by the user), may go straight to the queue after the commit. One that cannot be lost goes to the **outbox**: a row written in the **same transaction** as the write and delivered to the queue by a reader (`cache-and-queues.md`). A queue called after the commit is not atomic: if the process dies between the commit and the `add`, the consequence is lost.
5. **Two owners writing together is a sign of a wrong boundary.** The ways out, in this order:
   - the tables form one aggregate and go to the **same owner**, if the invariant requires it and the aggregate stays small (`table-ownership.md`);
   - the **flow is split into stages**, each one whole, with one owner per stage and the state between them visible and recoverable;
   - the fact on the other side becomes a **consequence** (rule 4).

   A shared transaction (transaction context, `tx` in the port, *unit of work* across modules) is not a way out.
6. **A table that is only born together with the root stays in the parent.** A 1:1 or dependent child, with no lifecycle of its own and always written together with the root, belongs to the root's aggregate. A submodule is for something that has its own trigger, routes and table. When the child's first record is born together with the root, the parent writes the root and calls the child, per rule 2 (`submodules.md`).
7. **The more stable one is the provider.** The graph arrow points to the more generic module, used by more modules. A read that would have to go against the arrow:
   - if the screen **only displays** the other module's data, the client composes the two routes;
   - if it needs to **filter, sort or paginate** by it, it becomes a dedicated read model (`table-ownership.md`, the exception).

## 2. Why

A shared transaction makes two modules commit and roll back together: they share locks, transaction time and failures. In practice they become a single module, while the import graph says they are two. Ports isolate the code, and the transaction undoes the isolation underneath. It is coupling that does not show up in any `import`.

The aggregate rule (Vernon, *Effective Aggregate Design*) is the same, seen from the model: a transaction changes one aggregate, and outside it consistency is eventual. The exception for more than one aggregate in the same module is the one Vernon himself admits (*Implementing Domain-Driven Design*, ch. 10, "Reasons to break the rules"), and that is why it requires the reason to be written down. The question that decides is **whose rule has to hold right now**. If it requires two tables of different owners at the same time, the tables belong to the same aggregate, or the rule is described the wrong way.

Rule 2 is what separates a healthy chain from a disguised one. If no later step can be refused by a business rule, the request has a single outcome (accepted, or refused before writing), and the rare infrastructure failure leaves a valid state that repeating completes. If a later step can be refused, the request would have two outcomes ("the company was saved, the employees were not"). That is the sign that they are two stages, and the product becomes clearer when they show up as such.

The order of the external step is the **saga**'s (Garcia-Molina and Salem, *Sagas*, 1987; Richardson, *Saga*): compensable steps, the pivot and retryable steps. It extends rule 2 to the case where something irreversible happens in the middle: instead of promising that nothing fails afterwards, it guarantees that what comes before can be undone and what comes after is completed.

The outbox is the *Transactional outbox* (Richardson): the message is born in the same transaction as the data, so both exist or neither exists, and the reader delivers at least once.

The direction toward the more stable one (*Stable Dependencies Principle*) prevents the generic module, which everyone depends on, from coming to depend on a specific capability. That would close a cycle, and the next specific capability would repeat the problem.

## 3. Example

All snippets are from the [worked example](./worked-example.md).

### Good: question through the port, the owner's write, consequence afterwards

```ts
// enrollments/enrollments.service.ts
async create(dto: CreateEnrollmentDto) {
  await this.assertCourseIsOpen(dto.courseId);            // question to the course owner
  await this.assertNotEnrolled(dto.courseId, dto.studentEmail);
  const enrollment = await this.repository.create(dto);   // only enrollments writes
  await this.emails.add('welcome', { enrollmentId: enrollment.id }, { jobId: `welcome-${enrollment.id}` }); // after the commit
  return enrollment;
}
```

### Bad: the consumer writes to the owner inside its own transaction

To show the total number of enrollments on the course page, someone writes a counter in `courses` together with the enrollment:

```ts
// ❌ enrollments.repository.ts — tx crossing the port
async create(data: CreateEnrollmentDto) {
  return this.db.$transaction(async (tx) => {
    const enrollment = await tx.enrollment.create({ data, select: ENROLLMENT_SUMMARY });
    await this.courseCatalog.incrementEnrollmentCount(tx, data.courseId); // ORM type in the port, two owners in the transaction
    return enrollment;
  });
}
```

The counter is a **derived fact** of `enrollments`: whoever counts is whoever holds the enrollments. `courses` does not store the total. Whoever needs it asks the owner (rule 7, on the display side).

### Healthy chain: the parent writes the root and calls the child

If every course were born with a first welcome lesson:
1. `courses` checks everything that can be refused (title, permission);
2. writes the course;
3. calls `lessonsService.createWelcome(courseId)`.

Creating the lesson has no business refusal. If it fails because of infrastructure, the course stays as a draft, with no lessons (a valid state), and repeating the operation creates the missing lesson.

### Bad: a single submission with a step that can be refused

"Create the course already with all its lessons, in a single submission", where each lesson can be refused (duplicate position, invalid duration for the course type), would give the request two outcomes. The way out is the flow in stages, which the worked example already has: the course is born as a draft, the lessons come in through the submodule, and `publish` checks the count by asking the lessons' owner. Each stage is whole. The intermediate state ("course without lessons, not published") is visible and blocks nothing.

### External step: compensable, pivot, retryable

If enrolling in a paid course charged the card:

```text
compensable                 pivot                        retryable
reserve the spot  ───────►  charge the card  ────────►  confirm the enrollment, email
  ↑ compensation: release     no way back                 repeated until it succeeds
    the spot if the charge fails
```

Every business refusal (course open, student not yet enrolled) is checked before the reservation. A charge refused by the bank is a pivot failure: the spot is released and the enrollment does not exist. A charge accepted: the confirmation comes afterwards, with the charge's key, and repeating it does not charge again.

### A table that is only born with the root

If each course had 1:1 settings (`CourseSettings`), always written together with the course and with no route of their own, they would belong to the `courses` aggregate, written by `courses.repository`. They would not get a `settings/` submodule just because they have a table.

### Read against the arrow

`enrollments → courses`. The course listing wants to show how many students each course has, but `courses` cannot ask `enrollments` (cycle).

- **Only display:** `enrollments` exposes the count in batch, with the ids in the body (`POST /enrollments/course-counts` with `{ courseIds }`), and the client joins it with the courses page. A list of ids does not go in a query string: it pollutes the URL, grows up to the size limit and exposes identifiers in logs (`../../frontend-modules/reference/urls-and-routes.md`).
- **Sort the courses by number of students, paginating:** the sort needs the data in the database, so the query becomes a dedicated read model (`course-reports/`), declared as the exception in `table-ownership.md`.

## 4. Checklist

- [ ] Does each transaction write the tables of **one** owner, inside that owner's repository?
- [ ] Inside the owner, does the transaction change one aggregate, and does one that changes more than one have the invariant written on the method and in the documentation?
- [ ] Does no service, port or adapter signature receive `tx` or an ORM type?
- [ ] Is there no transaction context or *unit of work* crossing a module?
- [ ] Does a request that chains owners check every business refusal before the first write, leave a valid state at each step and resume when repeated?
- [ ] Did a step that can be refused by a business rule become its own stage, instead of staying at the end of a request that already wrote something?
- [ ] Is an irreversible external step the pivot: only compensable steps before it, with the compensation written, and only retryable steps after it?
- [ ] When the rule owner is not the table owner, does it validate through the port and send the whole command?
- [ ] Does every consequence (notification, email, link, invitation, recalculation) go out after the commit and is it idempotent?
- [ ] Is a consequence that cannot be lost in the outbox, written in the same transaction as the write, and not in a queue called after the commit?
- [ ] Was a use case that asked for two owners together resolved by aggregate, stages or consequence, and is the choice documented?
- [ ] Does a 1:1 or dependent table, written only together with the root, live in the parent and not in a submodule?
- [ ] Does the graph point to the more stable module, and is a read against the arrow either composition on the client (only display) or a read model (filter, sort, paginate)?

## 5. Cross-links

- Transaction in the repository, named for its purpose, with the plan computed by the service: `module-anatomy.md`.
- The parent orchestrates the child; the child does not write to the parent: `submodules.md`.
- Port declared by the consumer; command through the port; read model as the exception: `table-ownership.md`.
- Short transaction and nothing external inside it: `queries.md`.
- Queue, deterministic `jobId`, enqueue after the commit: `cache-and-queues.md`.
