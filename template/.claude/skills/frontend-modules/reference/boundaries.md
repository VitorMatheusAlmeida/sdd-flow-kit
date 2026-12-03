# Boundaries — import rules by type and by scope

## 1. Principle

Two dimensions of rules, as in the Nx *module boundaries*, enforced by lint at `error`:

| Source type | May import |
|---|---|
| `app` (routes) | `feature`, `ui`, `util` |
| `feature` | `ui`, `data-access`, `util` — **never another `feature`** |
| `ui` | `ui`, `util` |
| `data-access` | `data-access`, `util` |
| `util` | `util` |

| Source scope | May import |
|---|---|
| `feature`/`ui` of `<scope>` | any scope, in the types allowed above |
| `data-access` of `<scope>` | its own scope and `shared` |
| `util` of `<scope>` | its own scope and `shared` |
| `shared` | only `shared` |

And always: **no cycles**, no barrels.

## 2. Why

- **`feature` does not import `feature`.** A journey that stitches another can no longer be understood on its own and opens the way to cycles. A reused block (a course picker used in two journeys) goes down: the visual part to `ui`, the data to `data-access`, and each journey wires the two. The current Nx recipe forbids the same ("`feature` cannot depend on app or another feature").
- **`data-access` does not cross scopes.** That is what guarantees one cache key per resource: `enrollments/data-access` never calls the courses API. Whoever needs both is the `feature`, which composes.
- **`ui` does not fetch data.** A presentational component that fetches becomes two components with different data on the same screen.
- **Lint, not agreement.** With a small team, review lets things through; a rule at `warn` becomes a convention. A new rule is fired against a file that breaks it before it is adopted, so as not to claim a protection that does not exist.

## 3. Example

Every snippet comes from the [worked example](./worked-example.md).

### Composing two resources: in the `feature`

```ts
// enrollments/feature-course-summary/use-course-enrollment-summary.ts
import { useCourses } from '@/courses/data-access/queries';            // ✅ feature → data-access of another scope
import { useEnrollmentCounts } from '@/enrollments/data-access/queries';

export function useCourseEnrollmentSummary(filters: CourseFilters) {
  const courses = useCourses(filters);
  const counts = useEnrollmentCounts(courses.data?.items.map((course) => course.id) ?? []);
  return {
    ...courses,
    items: courses.data?.items.map((course) => ({ ...course, enrollmentCount: counts.data?.get(course.id) ?? 0 })),
  };
}
```

The composition only **joins for display**. If it had to filter, sort or paginate by the count, it would be a case for a read model in the backend.

### What the lint refuses

```ts
// ❌ enrollments/data-access/queries.ts → data-access of another scope (a second key for courses)
import { fetchCourses } from '@/courses/data-access/api';

// ❌ enrollments/feature-enrollment → another feature
import { CoursesFilters } from '@/courses/feature-catalog/components/courses-filters';

// ❌ courses/ui/courses-table.tsx → data-access (ui that fetches)
import { useCourses } from '@/courses/data-access/queries';
```

### Configuration (`eslint-plugin-boundaries`)

```js
// eslint.config.mjs (excerpt)
settings: {
  'boundaries/elements': [
    { type: 'app', pattern: 'src/app/**' },
    { type: 'feature', pattern: 'src/*/feature-*/**', capture: ['scope', 'name'] },
    { type: 'ui', pattern: 'src/*/ui/**', capture: ['scope'] },
    { type: 'data-access', pattern: 'src/*/data-access/**', capture: ['scope'] },
    { type: 'util', pattern: 'src/*/util/**', capture: ['scope'] },
  ],
},
rules: {
  'boundaries/element-types': ['error', {
    default: 'disallow',
    rules: [
      { from: 'app', allow: ['feature', 'ui', 'util'] },
      { from: 'feature', allow: ['ui', 'data-access', 'util'] },
      { from: 'ui', allow: ['ui', 'util'] },
      { from: 'data-access', allow: [['data-access', { scope: '${from.scope}' }], ['data-access', { scope: 'shared' }], 'util'] },
      { from: 'util', allow: [['util', { scope: '${from.scope}' }], ['util', { scope: 'shared' }]] },
    ],
  }],
  'import/no-cycle': 'error',
},
```

### Configuration with Nx (`@nx/enforce-module-boundaries`)

In an Nx workspace the same rules are constraints over project **tags** (`platform:*`, `scope:*`, `type:*`). The complete `depConstraints`, including the per-scope rule written with `allSourceTags` ("`data-access` of scope X uses only X and `shared`"), is in `nx-workspace.md`. In short:

```js
// eslint.config.mjs (excerpt)

## 4. Checklist

- [ ] No `feature` imports another `feature`?
- [ ] No `data-access` imports the `data-access` of another scope (except `shared`)?
- [ ] No `ui` imports `data-access` or `feature`?
- [ ] `shared` imports no scope?
- [ ] Composition of two resources lives in a `feature` and only joins for display?
- [ ] A block reused by two journeys went down to `ui` + `data-access`?
- [ ] The rules are in the lint at `error`, with cycles forbidden, and were tested against a violation?
- [ ] In an Nx workspace, every project is tagged and the constraints of `nx-workspace.md` (platform, type, per-scope data-access) are in place?

## 5. Cross-links

- Where each type lives: `module-anatomy.md`.
- The Nx workspace, tags and full constraints: `nx-workspace.md`.
- Why the backend sometimes does not return the label of the other resource: `../../modulos-backend/reference/cross-module-writes.md` (rule 7).
- Batch of ids in the body, for composition: `urls-and-routes.md`.
