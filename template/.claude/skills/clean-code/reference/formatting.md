# Formatting — Clean Code, ch. 5

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

Formatting is **communication** — and communication is the professional's first job. The reader finds things by eye: what is **related stays close** and reading **goes down from the high level to the detail**. The mechanical part (spaces, width, quotes) belongs to the tool; what remains — *what sits next to what, and in which order* — is yours.

## Why it matters

- You navigate code by spatial memory ("it was down there, near function X"). A consistent layout becomes a map; a random one forces rereading.
- Proximity communicates relation: what is together, the eye reads as together. Distance forces scrolling and the thread is lost.
- Arguing about commas and quotes in a PR is waste. The tool ends that debate and frees the review for what matters.

## The rules (with examples in our stack)

### 1. The mechanics belong to the tool — Prettier + ESLint
Line width, quotes, semicolons, indentation, spaces around operators: **none of this is a human decision**. It is Martin's "team rule" — the team agrees **once** (in the project config) and the machine applies it on every save or commit. Use the configuration the repository already has; your energy goes to the rules below, which the tool does **not** solve.

### 2. A small file tells a story (the newspaper metaphor)
The name at the top says what it is about; high-level concepts come first, and detail goes down. A thousand-line file is the symptom — split it by responsibility.
```text
// bad: courses.service.ts with 1200 lines — course, lessons, enrollment, report
// good: each responsibility in its own file and folder
//   courses/courses.service.ts · courses/lessons/lessons.service.ts · enrollments/enrollments.service.ts
```
Do not solve a big file by putting several services side by side in the same folder: the second service is a sign of a second responsibility that deserves its own place.

### 3. A blank line separates thoughts; its absence joins them
Vertical space between blocks with different ideas; **no** space between tightly related lines.
```ts
// bad: get, validate and act piled up without breathing room
const course = await this.findById(id);
this.assertNotPublished(course);
const lessonCount = await this.lessonsService.countByCourse(id);
this.assertHasLessons(lessonCount);
return this.repository.update(id, { isPublished: true });
// good: each "get + validate" pair together; the action apart
const course = await this.findById(id);
this.assertNotPublished(course);

const lessonCount = await this.lessonsService.countByCourse(id);
this.assertHasLessons(lessonCount);

return this.repository.update(id, { isPublished: true });
```

### 4. Declare a variable close to where it is used
The variable is born where it serves, not in a block of declarations at the top of the function.
```ts
// bad: declared at the top, used 15 lines later
let totalMinutes = 0;
// ...a lot in between...
totalMinutes = sumDurations(lessons);
// good: born at the point of use
const totalMinutes = sumDurations(lessons);
```

### 5. Vertical order: the high level at the top, detail below
The call points down — the called function comes **after** the caller. In NestJS: public methods at the top, private ones below.
```ts
// good: read from the top (what) to the bottom (how)
async create(courseId: number, dto: CreateLessonDto) {
  await this.assertPositionIsFree(courseId, dto.position);
  return this.repository.create({ ...dto, courseId });
}

private async assertPositionIsFree(courseId: number, position: number) { /* ... */ }
```

### 6. Group by affinity, not by category
What is **read together and changes together** stays together. Do not scatter one flow just because the pieces are "of different kinds".
```tsx
// bad: every useState at the top, far from who uses it
const [isOpen, setIsOpen] = useState(false);
const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
// ...50 lines...
// good: the editing state lives next to the handler that moves it
const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
const startEditing = (lesson: Lesson) => setEditingLesson(lesson);
```

## Checklist (quick review)

- [ ] Do the project's **Prettier/ESLint** run on save or commit? (the mechanics never reach the PR)
- [ ] Does the file **fit in your head**? (hundreds, not thousands, of lines → one responsibility)
- [ ] Was a big file split by responsibility, not by stacking several services in one folder?
- [ ] Do blank lines separate **blocks of thought** — and is what is tightly related kept together?
- [ ] Is each variable **born close** to where it is used?
- [ ] Does reading **go down** from the high level to the detail (caller above callee)?
- [ ] Is what is **read together kept together** (affinity), not scattered by category?

## Cross-links

- `functions.md` — small functions and files are a precondition for good formatting; vertical order = caller above callee.
- `names.md` — the newspaper metaphor starts with a file name that already says what it is about.
- `comments.md` — banners and separators made of comments are noise; blank lines and a fixed order solve it.
- `smells.md` — a giant file and a messy vertical order are smells of the **G** family.
