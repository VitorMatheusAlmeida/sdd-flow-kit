# Anatomy — scope × type, and what goes in each folder

## 1. Principle

Every file answers two questions: **which resource it belongs to** (scope) and **what role it has** (type: `feature`, `ui`, `data-access`, `util`). The answer is its path: `src/<scope>/<type>/`. `src/app/` only holds routes, layouts and shells. `src/shared/` is the scope of what has no domain.

## 2. Why

Two questions with a fixed answer make a file found at first try and prevent the most expensive frontend failures:
- **data without an owner:** two screens each creating their own call and cache key for the same resource. `data-access` is the single owner;
- **the fat route:** an 800-line page inside `app/`. The route is a shell, and the screen lives in the `feature`;
- **the journey with no home:** a three-route use case spread over three route folders. The `feature` is the whole journey, however many routes and groups it has.

## 3. Example

Every snippet comes from the [worked example](./worked-example.md).

### The four types inside a scope

```text
src/courses/
├── feature-catalog/                 "catalog" journey: list, detail, publish
│   ├── pages/  courses-list-page.tsx  course-detail-page.tsx
│   └── components/  courses-filters.tsx  publish-course-button.tsx
├── data-access/                     the courses resource of the API
│   ├── api.ts                       wraps the generated client; translates only when it differs from the screen
│   ├── queries.ts                   courseKeys + useCourses, useCourse, useCourseOptions, usePublishCourse
│   └── schema.ts                    zod for filters and forms; types via z.infer
├── ui/                              presentation of the resource, through props
│   ├── courses-table.tsx  course-status-badge.tsx  course-picker.tsx
└── util/
    └── format.ts                    courseStatusLabel
```

| Folder | Does | Does not |
|---|---|---|
| `feature-<journey>/` | the pages and steps of the journey, the screen hook (`use-<journey>.ts`), the wiring between `ui` and `data-access` | import another `feature`; build API URLs |
| `data-access/` | `api.ts`, `queries.ts` (keys, reads, mutations, invalidation), `schema.ts` | render, show toasts, import another scope's `data-access` |
| `ui/` | components that receive everything through props | fetch data, know routes |
| `util/` | pure display functions | have side effects |

### `app/` is a shell

```tsx
// app/(private)/cursos/page.tsx
import { CoursesListPage } from '@/courses/feature-catalog/pages/courses-list-page';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  return <CoursesListPage searchParams={await searchParams} />;
}
```

### A multi-route journey: one `feature`, several shells

Enrollment has three routes. If one of them were in another group (`(private)`), nothing would change: the group belongs to the route, not to the journey.

```text
app/(public)/cursos/[courseId]/inscricao/page.tsx           → <EnrollmentFormStep />
app/(public)/cursos/[courseId]/inscricao/confirmar/page.tsx → <EnrollmentConfirmStep />
app/(public)/inscricao/concluida/page.tsx                    → <EnrollmentDone />

src/enrollments/feature-enrollment/
├── steps.ts                     order of the steps and the route of each, in one place
├── use-enrollment-flow.ts       current step, next step, guard against a skipped step
└── steps/  enrollment-form-step.tsx  enrollment-confirm-step.tsx  enrollment-done.tsx
```

### Which scope a multi-resource journey lives in

In the scope of the resource it **creates or changes**. Enrollment uses courses (to choose one) and creates an enrollment, so it lives in `enrollments/`. A screen that only composes, changing nothing (a dashboard), gets an area scope (`dashboard/feature-overview/`), with no `data-access`.

### `shared/` is neutral

`shared/data-access/` holds the single transport and the client generated from OpenAPI (`contract.md`). `shared/ui/` is the design system. A component that knows what a "published course" is belongs to the domain and lives in `courses/ui/`.

### The same taxonomy in an Nx workspace

With more than one frontend, each `<scope>/<type>` folder becomes a library; nothing in the taxonomy changes.

| Single application | Nx workspace |
|---|---|
| `src/app/` | `apps/web/` (the shell: routes, providers) |
| `src/courses/data-access/` | `libs/web/courses/data-access/` (tags `platform:web`, `scope:courses`, `type:data-access`) |
| `src/courses/feature-catalog/` | `libs/web/courses/feature-catalog/` (`type:feature`) |
| `src/shared/ui/` | `libs/web/shared/ui/` (`scope:shared`, `type:ui`) |
| pure code usable by another client | `libs/neutral/<name>/` (`platform:agnostic`) |

Layout, tags and constraints: `nx-workspace.md`.

### The name matches the file

`courses-table.tsx` exports `CoursesTable`. A journey folder carries the name of the use case (`feature-catalog`, `feature-enrollment`), never the name of the technical screen. A suffix says what, never when (`-v2`, `-new`).

## 4. Checklist

- [ ] Every file is in `src/<scope>/<type>/`, in `src/app/` (route) or in `src/shared/<type>/`?
- [ ] `page.tsx` in `app/` is a shell of a few lines, rendering the page of a `feature`?
- [ ] Each journey is one `feature-<journey>/`, even when it has several routes or groups?
- [ ] A journey that uses several resources is in the scope of the resource it creates or changes?
- [ ] `data-access/` has `api.ts`, `queries.ts` and `schema.ts`, and is the only owner of the resource's keys?
- [ ] `ui/` only presents, through props?
- [ ] `ui/` and `util/` exist only with content; there is no `index.ts` barrel?
- [ ] Files in `kebab-case`, the symbol named after the file, no historical suffix?

## 5. Cross-links

- Who imports whom, and the lint: `boundaries.md`.
- The same anatomy as an Nx workspace: `nx-workspace.md`.
- The generated client `data-access` wraps: `contract.md`.
- Keys, mutations and the screen hook: `data-and-state.md`.
