# Submodules — when to split, and in which direction

## 1. Principle

A second responsibility inside a module gets **a folder named after the subdomain**, containing its own complete set and its own `.module.ts`. The parent imports the child and injects its service; **the child never knows the parent**. The maximum depth is **two levels**: when a submodule would need submodules of its own, it is promoted to a sibling module.

## 2. Why

Splitting by subdomain keeps together what changes together. "Assembling the lessons of a course" changes when the way of organizing content changes; "publishing the course" changes when the publication criterion changes. Different triggers, different routes, different tests — two sets, not one service with fifteen methods.

The **direction** of the dependency is what avoids the knot. Parent knows child is a hierarchy: it reads from top to bottom and the child is testable alone, with a double of only its own repository. Child knows parent closes a cycle — and a cycle between modules costs three concrete things: Nest only resolves it with `forwardRef`, the child's test starts to require the whole parent, and the module graph no longer has an entry point.

The two-level limit exists because the third adds no information — it only hides. `courses/lessons/materials/attachments/` does not say better where something lives than sibling subdomains do; it only says that someone kept pushing things inward. The need for a third level is the sign that the middle subdomain has become large enough to be a module in its own right.

## 3. Example

All snippets are from the [worked example](./worked-example.md).

### Submodule or client module: who calls whom?

Before creating the child folder, ask: **does any use case of the parent call this module?**

- **Yes** → submodule. The parent imports the child, the child does not know the parent, and the parent coordinates by passing the data as an argument. This is `courses/lessons/`: publishing a course counts the lessons, and adding a lesson goes through the parent, which checks that the course exists.
- **No, and it is the module that needs data from the parent** → **client** module. It sits **beside** the parent, not inside it: it imports the parent's module, declares the port it needs, the parent provides it and exports the token, and the module has its own controller. This is `enrollments/`: `courses` never calls enrollment, but the enrollment needs to know whether the course is open.
- **Smell that gives it away**: `forwardRef` between parent folder and child folder, or a "child" that only exists to read data from the parent.
- **It goes back to being a submodule** if the flow starts to change the parent's state in the same transaction — then the owner of the rule is the parent.
- **Each one writes only its own tables, each in its own transaction.** The child never writes the parent's table, and the parent never writes the child's. A 1:1 or dependent table, written only together with the root, belongs to the parent's aggregate and does not become a submodule. When the use case involves both (the child's first record is born with the root, or the child's decision has a consequence in the parent), the parent orchestrates:
  - every business refusal is checked before the first write;
  - the parent writes, or calls the child, one at a time;
  - each step leaves a valid state and repeating it resumes (`cross-module-writes.md`, rule 2).

The folder reflects the import graph, not the closeness of subject matter. Nest does not read folders; a nested folder promises hierarchy, and if the graph points the other way the promise is false.

```text
courses/                                  ← does not import enrollments
├── adapters/course-catalog.adapter.ts    ← implements enrollments' port
└── lessons/                              ← submodule: courses calls lessons
enrollments/                              ← imports CoursesModule
├── enrollments.tokens.ts
└── ports/course-catalog.provider.ts      ← declared here
```

### When to split

Split when the three signs appear **together**:

1. **Its own trigger** — the reason for change is different, or whoever triggers the flow is someone else.
2. **Its own routes** — endpoints that are not a variation of the parent's.
3. **Its own table**, or an aggregate of its own to persist.

With one or two of the three, it is a method in the parent's service. With all three, it is a submodule.

**Deliberate counterexample:** a child table that is only written through the aggregate root does **not** get a submodule. `completed_lessons` belongs to the enrollment: it has no route of its own nor a lifecycle of its own, so it lives in the `enrollments` set, written by its repository.

### The direction of the dependency

The parent injecting the child's service is legitimate and is the normal arrangement — they belong to the same boundary, so there is no port in between:

```ts
// courses/courses.module.ts — the parent imports the child's module
@Module({
  imports: [LessonsModule],
  controllers: [CoursesController],
  providers: [CoursesService, CoursesRepository /* …enrollments adapter */],
})
export class CoursesModule {}

// courses/courses.service.ts — and injects the child's service directly
async publish(id: number) {
  const course = await this.findById(id);
  this.assertNotPublished(course);
  const lessonCount = await this.lessonsService.countByCourse(id); // asks the owner of the lessons
  this.assertHasLessons(lessonCount);
  return this.repository.update(id, { isPublished: true });
}
```

Note that the count is **delegated to the owner**: the parent does not build a query over the child's table.

**Bad** — the child reaches up to the parent (to create a lesson, the child goes to check that the course exists):

```ts
// courses/lessons/lessons.module.ts
@Module({
  imports: [forwardRef(() => CoursesModule)], // ← the forwardRef is the symptom
  providers: [LessonsService, LessonsRepository],
})
export class LessonsModule {}

// courses/lessons/lessons.service.ts
constructor(
  private readonly repository: LessonsRepository,
  private readonly coursesService: CoursesService, // ← child knowing the parent
) {}

async create(courseId: number, dto: CreateLessonDto) {
  await this.coursesService.findById(courseId);
  return this.repository.create({ ...dto, courseId });
}
```

**Good** — the parent coordinates and passes what only it knows:

```ts
// courses/courses.service.ts — "the course exists" is the parent's knowledge
async addLesson(courseId: number, dto: CreateLessonDto) {
  await this.findById(courseId);
  return this.lessonsService.create(courseId, dto);
}

// courses/lessons/lessons.service.ts — self-sufficient
async create(courseId: number, dto: CreateLessonDto) {
  await this.assertPositionIsFree(courseId, dto.position);
  return this.repository.create({ ...dto, courseId });
}
```

Three measurable gains: the cycle disappears, the course query happens once, and the child's test no longer needs a double of the parent's service.

**Practical rule:** when a flow **of the parent** needs data from both sides, the parent coordinates. What only the parent knows enters the child as an **argument**, never as an injected dependency.

**When this recipe does not fit.** It presupposes that the parent calls the child. If no use case of the parent calls the module — enrollment is the example: the student enrolls, and `courses` never triggers it —, forcing the parent to coordinate makes it the orchestrator of an aggregate that is not its own, and the parent's service grows with every change in someone else's flow. That is a client module (see "who calls whom?"), not a submodule.

### The child does not open a port to the parent

Ports and adapters serve to cross a **domain boundary**, and the inversion they perform exists to allow dependency between domains without a cycle. Between parent and child there is no boundary to cross: they are the same aggregate, and the direction is already settled by the hierarchy.

So the child **does not declare a port for the parent to implement**, even if that technically "solved" the cycle:

```ts
// ❌ courses/lessons/ports/course-existence.provider.ts
export interface ICourseExistenceProvider {
  exists(courseId: number): Promise<boolean>;
}
// and courses.module.ts providing the token with an adapter of the parent itself
```

The *import* cycle disappears, but the real problem remains: the child still **initiates** a question that goes up the hierarchy, its test again needs a double of the parent's world, and the top-to-bottom reading is lost. The port there is **ceremony with the cost of coupling and without the benefit of inversion**. What solves it is the parent passing the data as an argument — and the child's signature says exactly what it needs.

This also holds for the case that tempts the most: **notification**. A child that notifies someone does not look up the recipient — it **receives** the list. Whoever knows who must be notified is whoever coordinates the flow.

### Where the route lives

The folder where an operation lives is decided by the data it touches; **the route** is decided by where the effect ends. There is a single answer for each case:

| The route… | Controller |
|---|---|
| only reads or writes tables of its own submodule | the **child's** (`PUT /lessons/order`, `DELETE /lessons/:id`) |
| needs data from the parent or triggers an effect that belongs to the parent | the **parent's** (`POST /courses/:id/lessons`) |
| is initiated by the resource of a **client module** | the **client module's**, with the foreign data through a port (`POST /enrollments`) |

The write stays in the owner's repository; what changes place is the **coordination**. What is **not** acceptable is the child triggering the parent's effect so it can keep the route at home.

A good side effect of this rule: it supports **one service per module**. Without it, the temptation is to create a second service in the child just to orchestrate what crosses over — and the second service is the first step towards the `services/` folder.

### Submodule, sibling of the parent, or separate module

| Sign | Stays a submodule | Becomes a sibling module |
|---|---|---|
| The subdomain only exists attached to the parent | ✅ | |
| External consumers ask for its data, but always from the parent | ✅ | |
| Would need submodules of its own | | ✅ |
| Gained an independent lifecycle — exists without the parent | | ✅ |
| Has an external consumer whose subject is not the parent | | ✅ |

**Record these triggers in writing** when deciding to keep it inside. Without that, the next discussion becomes intuition and the answer changes depending on who is tired.

### Two sibling subdomains instead of a nested one

When the new subdomain is *about* an existing one — supporting materials are about lessons —, the temptation is to nest. Preferring siblings inside the same parent keeps the two levels, and the name prefix carries the link:

```text
courses/
├── courses.{module,controller,service,repository}.ts
├── lessons/               lessons of the course
└── lesson-materials/      supporting materials for the lessons
```

Each one keeps one controller, one service, one repository.

## 4. Checklist

- [ ] Does the subdomain have its own trigger, its own routes **and** its own table? (fewer than the three: it is a method in the parent)
- [ ] Is the folder named after a subdomain, not a layer?
- [ ] Does the submodule have its own `.module.ts`, and does the parent import it?
- [ ] Does no file of the submodule import a service, module or DTO of the parent?
- [ ] Does any use case of the parent call this module? (no, and it needs data from the parent: it is a client module, beside the parent)
- [ ] Is there no `forwardRef` between parent and child?
- [ ] Is a flow that crosses both sides coordinated by the parent, with the data entering as an argument?
- [ ] Does the parent delegate to the child what belongs to the child (counting, validating, writing), instead of querying its table?
- [ ] Is each route in the controller that the table above indicates, with no "for convenience" alternative?
- [ ] Did the depth stay at two levels?
- [ ] Are the triggers for promotion to a sibling module recorded in the written decision?

## 5. Cross-links

- The whole `courses` / `courses/lessons` / `enrollments` set: `worked-example.md`.
- Layout of the set and of the supporting folders: `module-anatomy.md`.
- Who may query which table, and what crosses through a port: `table-ownership.md`.
- **Splitting a module is refactoring — it requires a test first:** `../../clean-code/reference/refactoring.md`.
