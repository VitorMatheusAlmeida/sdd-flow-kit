# Worked example — the frontend every example comes from

## 1. Principle

Every example in `frontend-modules` comes from **this** fictional set: the frontend of the same domain as the backend's worked example (courses, lessons and enrollments, `../../modulos-backend/reference/worked-example.md`), organized as scope × type and consistent with itself. A **good** example is an excerpt from here; a **bad** one is a variation with the defect in plain sight. No example comes from a real project.

It is a pt-BR product: URL segments, searchParams and screen texts are in Portuguese; identifiers are in English.

## 2. Why

An agent copies examples more strongly than it obeys text. An example taken from a real screen carries that screen's accidents. A single worked example keeps rules and examples in agreement, and leaves the project's code where it belongs: **measured**, never copied.

## 3. Example

### Backend routes this frontend consumes

| Route | Owner in the backend | Used by |
|---|---|---|
| `GET /courses?search&isPublished&page&pageSize` → `{ items, total }` | `courses` | `courses/feature-catalog` |
| `GET /courses/:id`, `POST /courses/:id/publish` (returns `canPublish` in the detail) | `courses` | `courses/feature-catalog` |
| `GET /courses/options` → `[{ id, label }]` | `courses` | course picker (bounded catalogue) |
| `POST /enrollments` | `enrollments` | `enrollments/feature-enrollment` |
| `POST /enrollments/course-counts` with `{ courseIds }` | `enrollments` | `enrollments/feature-course-summary` (batch in the body) |

### Tree

```text
src/
├── app/                                              routes and shell
│   ├── (private)/
│   │   ├── layout.tsx                                checks the session on the server
│   │   ├── cursos/page.tsx                           → courses/feature-catalog
│   │   ├── cursos/[courseId]/page.tsx                → courses/feature-catalog
│   │   ├── cursos/[courseId]/error.tsx
│   │   └── matriculas/por-curso/page.tsx             → enrollments/feature-course-summary
│   └── (public)/
│       ├── cursos/[courseId]/inscricao/page.tsx      → enrollments/feature-enrollment (step 1)
│       ├── cursos/[courseId]/inscricao/confirmar/page.tsx  → (step 2)
│       └── inscricao/concluida/page.tsx              → (step 3)
│
├── courses/
│   ├── feature-catalog/
│   │   ├── pages/        courses-list-page.tsx  course-detail-page.tsx
│   │   └── components/   courses-filters.tsx  courses-section.tsx  publish-course-button.tsx
│   ├── data-access/      api.ts  queries.ts  schema.ts
│   ├── ui/               courses-table.tsx  course-status-badge.tsx  course-picker.tsx
│   └── util/             format.ts
│
├── enrollments/
│   ├── feature-enrollment/                           a 3-route journey
│   │   ├── steps.ts  use-enrollment-flow.ts
│   │   └── steps/        enrollment-form-step.tsx  enrollment-confirm-step.tsx  enrollment-done.tsx
│   ├── feature-course-summary/                       composes courses + counts
│   │   ├── pages/course-enrollment-summary-page.tsx
│   │   └── use-course-enrollment-summary.ts
│   └── data-access/      api.ts  queries.ts  schema.ts
│
└── shared/
    ├── data-access/api/  client.ts  server.ts  errors.ts  generated/   (client generated from OpenAPI)
    ├── ui/               badge.tsx  table-skeleton.tsx  error-alert.tsx  empty-state.tsx  page.tsx  …
    └── util/             safe-redirect.ts  debounce.ts
```

### `courses/data-access/schema.ts`

```ts
export const courseFiltersSchema = z.object({
  busca: z.string().trim().optional(),
  situacao: z.enum(['publicado', 'rascunho']).optional(),
  pagina: z.coerce.number().int().min(1).catch(1),
});
export type CourseFilters = z.infer<typeof courseFiltersSchema>;

export function toCourseQuery(filters: CourseFilters) {
  return {
    search: filters.busca,
    isPublished: filters.situacao === undefined ? undefined : filters.situacao === 'publicado',
    page: filters.pagina,
    pageSize: 20,
  };
}
```

### `courses/data-access/api.ts`

```ts
import {
  coursesControllerFindAll,
  coursesControllerFindOne,
  coursesControllerOptions,
  coursesControllerPublish,
} from '@/shared/data-access/api/generated';

export const fetchCourses = (filters: CourseFilters) => coursesControllerFindAll(toCourseQuery(filters));
export const fetchCourse = (id: number) => coursesControllerFindOne(id);
export const fetchCourseOptions = () => coursesControllerOptions();
export const publishCourse = (id: number) => coursesControllerPublish(id);
```

### `courses/data-access/queries.ts`

```ts
export const courseKeys = {
  all: ['courses'] as const,
  lists: () => [...courseKeys.all, 'list'] as const,
  list: (filters: CourseFilters) => [...courseKeys.lists(), filters] as const,
  detail: (id: number) => [...courseKeys.all, 'detail', id] as const,
  options: () => [...courseKeys.all, 'options'] as const,
};

export const useCourses = (filters: CourseFilters) =>
  useQuery({ queryKey: courseKeys.list(filters), queryFn: () => fetchCourses(filters) });

export const useCourse = (id: number) => useQuery({ queryKey: courseKeys.detail(id), queryFn: () => fetchCourse(id) });

export const useCourseOptions = () =>
  useQuery({ queryKey: courseKeys.options(), queryFn: fetchCourseOptions, staleTime: 10 * 60_000 });

export function usePublishCourse() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: publishCourse,
    onSuccess: (course) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.setQueryData(courseKeys.detail(course.id), course);
      router.refresh(); // the detail is a Server Component
    },
  });
}
```

### `courses/util/format.ts` and `courses/ui/course-status-badge.tsx`

```ts
export const courseStatusLabel = (course: { isPublished: boolean }) => (course.isPublished ? 'Publicado' : 'Rascunho');
```

```tsx
export function CourseStatusBadge({ course }: { course: { isPublished: boolean } }) {
  return <Badge tone={course.isPublished ? 'success' : 'neutral'}>{courseStatusLabel(course)}</Badge>;
}
```

### `courses/feature-catalog/pages/course-detail-page.tsx` (Server Component)

```tsx
export async function CourseDetailPage({ courseId }: { courseId: number }) {
  const course = await fetchCourse(courseId); // server transport, with the session and no cache
  return (
    <Page title={course.title} aside={<CourseStatusBadge course={course} />}>
      <DescriptionList items={[{ label: 'Descrição', value: course.description ?? '—' }]} />
      {course.canPublish && <PublishCourseButton courseId={course.id} />}
    </Page>
  );
}
```

`canPublish` comes from the API. The frontend does not deduce "may publish" from `isPublished` and the lesson count.

### `courses/feature-catalog/components/publish-course-button.tsx` (the only client leaf)

```tsx
'use client';

export function PublishCourseButton({ courseId }: { courseId: number }) {
  const publish = usePublishCourse();
  return (
    <Button
      disabled={publish.isPending}
      onClick={() =>
        publish.mutate(courseId, {
          onSuccess: () => toast.success('Curso publicado'),
          onError: (error) => toast.error(presentableMessage(error)),
        })
      }
    >
      {publish.isPending ? 'Publicando…' : 'Publicar'}
    </Button>
  );
}
```

### `courses/ui/course-picker.tsx` (reused by two journeys, fetching nothing)

```tsx
export function CoursePicker({ options, value, onChange, loading }: CoursePickerProps) {
  return <SearchableSelect label="Curso" options={options} value={value} onChange={onChange} loading={loading} />;
}
```

Each journey that needs to choose a course wires `CoursePicker` to `useCourseOptions()`. Neither imports the other.

### `enrollments/feature-enrollment/steps.ts` and the journey hook

```ts
export const enrollmentSteps = {
  form: { label: 'Seus dados', path: (courseId: number) => `/cursos/${courseId}/inscricao` },
  confirm: { label: 'Confirmar', path: (courseId: number) => `/cursos/${courseId}/inscricao/confirmar` },
  done: { label: 'Concluída', path: () => '/inscricao/concluida' },
} as const;
```

`use-enrollment-flow.ts` is the example in `data-and-state.md` ("Screen hook"). The three routes in `app/(public)/` are one-line shells that render the step.

### `enrollments/data-access/`

```ts
// api.ts
export const createEnrollment = (payload: CreateEnrollmentPayload) => enrollmentsControllerCreate(payload);
export const fetchCourseCounts = (courseIds: number[]) => enrollmentsControllerCourseCounts({ courseIds }); // POST, ids in the body

// queries.ts
export const enrollmentKeys = { all: ['enrollments'] as const };

export function useEnrollmentCounts(courseIds: number[]) {
  return useQuery({
    queryKey: [...enrollmentKeys.all, 'course-counts', [...courseIds].sort()],
    queryFn: async () => new Map((await fetchCourseCounts(courseIds)).map((row) => [row.courseId, row.count])),
    enabled: courseIds.length > 0,
  });
}

export function useCreateEnrollment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createEnrollment,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: enrollmentKeys.all }),
  });
}
```

### `enrollments/feature-course-summary/use-course-enrollment-summary.ts`

The example in `boundaries.md`: the `feature` composes `courses/data-access` and `enrollments/data-access`, and only joins for display.

### `shared/`

```ts
// shared/data-access/api/errors.ts
const FALLBACK = 'Não foi possível concluir. Tente de novo.';
export function presentableMessage(error: unknown): string {
  const message = isApiError(error) ? error.body?.message : undefined;
  return typeof message === 'string' && message.length <= 300 ? message : FALLBACK;
}

// shared/util/safe-redirect.ts
export function safeRedirect(target: string | null): string {
  return target && target.startsWith('/') && !target.startsWith('//') ? target : '/';
}
```

### Tests

- `courses/util/format.test.ts`;
- `courses/data-access/schema.test.ts` (filters with defaults, `toCourseQuery`);
- `enrollments/feature-enrollment/use-enrollment-flow.test.tsx` (stubbed API: confirms and goes to "concluída"; the API's refusal shows up);
- `enrollments/feature-course-summary/use-course-enrollment-summary.test.tsx` (one count call per page, ids in the body).

## 4. Checklist

- [ ] Does the new example come from this set, or from a variation of it with the defect in plain sight?
- [ ] Does it agree with the backend's worked example (same routes, same owners) and with the scope × type rules?

## 5. Cross-links

- The backend of these routes: `../../modulos-backend/reference/worked-example.md`.
- Each rule the excerpts illustrate: the other pieces in this folder.
