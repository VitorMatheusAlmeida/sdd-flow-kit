# Components — one thing, style in place, accessible, tested

## 1. Principle

A component does one thing. Its style lives in it (`cva` variants, colour only through theme tokens), and the page **composes** without passing appearance `className`s. A presentational component of a resource lives in `<scope>/ui/`; a generic one in `shared/ui/`, with no domain. Whoever fetches data is the `feature`. Accessibility and tests are part of done.

## 2. Why

A page that fetches, filters, formats and opens three modals cannot be reviewed or tested, and becomes the file where every conflict happens. Style scattered across pages makes every screen have its own variation of the same button. A component that does not work with the keyboard or a screen reader excludes people and usually hides a structural defect (a clickable div instead of a button).

## 3. Example

Every snippet comes from the [worked example](./worked-example.md).

### Split by role

`courses-list-page.tsx` (in `feature-catalog`) composes `CoursesFilters` (reads and writes the URL), `CoursesSection` (the three states) and `NewCourseDialog` (the form). The table itself is `CoursesTable`, from `courses/ui/`: it receives the rows through props and fetches nothing. The fetching is in `data-access/queries.ts`, the status label in `util/format.ts`. Each dialog has its own file.

**`ui` × `feature`:** if the component fetches data, decides the next step or knows the route, it belongs to the `feature`. If it only receives and draws, it is the scope's `ui`, or `shared/ui` when it knows no domain.

### Style through variants

```tsx
// shared/ui/badge.tsx
const badge = cva('inline-flex items-center rounded-md px-2 text-xs font-medium', {
  variants: { tone: { neutral: 'bg-muted text-muted-foreground', success: 'bg-success/15 text-success' } },
  defaultVariants: { tone: 'neutral' },
});

// courses/ui/course-status-badge.tsx
<Badge tone={course.isPublished ? 'success' : 'neutral'}>{courseStatusLabel(course)}</Badge>
```

No `className="bg-green-500"` in the page, no hex in the component.

### Minimum accessibility

- every field has a linked `<label>`; the field error linked through `aria-describedby`;
- an action is a `<button>`, navigation is an `<a>`/`<Link>`; never a `div` with `onClick`;
- visible focus, logical tab order, a dialog traps and returns focus;
- an icon on its own has an accessible name (`aria-label`); contrast through theme tokens.

### Journey review before implementation

A component checklist does not prove that people can find or learn the journey. When a feature changes navigation or a critical task:

- use a cognitive walkthrough to check whether a first-time user has the goal, finds the next action, understands it and sees useful feedback;
- use tree testing for labels and hierarchy;
- observe representative users doing realistic tasks and record completion without help, time, error, recovery and abandonment;
- test back, cancel, refresh, lost network and return after authentication;
- measure each task separately instead of hiding one bad journey in an aggregate rate.

These methods find UX problems; the spec remains the owner of product decisions.

### Performance only with measurement

Long lists paginate in the backend. `memo`, `useMemo` and `useCallback` come in when the React Profiler shows rendering that hurts. Images with `next/image`. A heavy library used on one screen only comes in through a dynamic import.

### Tests

- **Pure function** (`format.ts`, `toXPayload`, schema): unit test, cheap and mandatory.
- **Hook with a composition rule**: test with the TanStack Query client and a stubbed API.
- **Flow**: the spec's walkthrough script covers end to end.
- A file that moves takes its test along, without changing the test's content.

## 4. Checklist

- [ ] Each component does one thing, and each dialog has its own file?
- [ ] `ui` only presents, through props; a generic component is in `shared/ui/`, with no domain?
- [ ] Style in variants inside the component, colour only through tokens, no appearance `className` coming from the page?
- [ ] Fields with labels, actions as `button`, visible focus, keyboard working, icons with accessible names?
- [ ] Render optimization only with a Profiler measurement?
- [ ] Pure functions and schemas have tests; composition hooks have tests with a stubbed API?
- [ ] Navigation and critical tasks had a cognitive walkthrough and realistic task test, with measures per journey?

## 5. Cross-links

- Visual intent (hierarchy, typography, rhythm): the skill configured in `walkthrough.designSkill` of `sdd.config.json`.
- One-thing functions, names: `../../clean-code/`.
- [Nielsen Norman Group: cognitive walkthroughs](https://www.nngroup.com/articles/cognitive-walkthroughs/).
- [Nielsen Norman Group: tree testing](https://www.nngroup.com/articles/tree-testing/).
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/).
