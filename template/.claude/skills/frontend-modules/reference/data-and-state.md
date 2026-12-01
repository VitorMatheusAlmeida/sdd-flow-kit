# Data and state — where each state lives

## 1. Principle

Each kind of state has a single owner:

| State | Owner |
|---|---|
| server data, on first render | Server Component, calling the scope's `data-access` |
| server data on the client (refresh, paginate without reload, mutation) | TanStack Query, with the key factory of the owning `data-access` |
| behaviour of a journey (current step, next step, building the payload) | the `feature`'s screen hook (`use-<journey>.ts`, the *view model*) |
| shareable screen state (filter, search, page, tab) | the URL (`urls-and-routes.md`) |
| form | react-hook-form + zod from `schema.ts` |
| local interaction state (open, selected, hover) | `useState` in the smallest component |
| interface state that crosses screens (theme, sidebar) | global store (zustand), and only that |

Server data is never copied into `useState` or a global store. There is no home-made cache.

## 2. Why

Two copies of the same data diverge: the list shows the course as published, the detail still shows it as a draft. With one owner per state, "why is it stale?" has a single answer, and invalidation has a single place. Server by default sends less JavaScript and shows the screen ready, without a cascade of loaders.

## 3. Example

Every snippet comes from the [worked example](./worked-example.md).

### Server Component by default, client on the leaves

```tsx
// courses/feature-catalog/pages/course-detail-page.tsx — Server Component
export async function CourseDetailPage({ courseId }: { courseId: number }) {
  const course = await fetchCourse(courseId, await serverSession()); // api.ts with the server session
  return (
    <Page title={course.title}>
      <CourseSummary course={course} />                 {/* server */}
      <PublishCourseButton courseId={course.id} />      {/* "use client": only the button */}
    </Page>
  );
}
```

`"use client"` at the top of the page because one button has state is the most expensive mistake: the whole page becomes JavaScript in the browser.

### One key factory per resource, in `data-access`

```ts
// courses/data-access/queries.ts
export const courseKeys = {
  all: ['courses'] as const,
  lists: () => [...courseKeys.all, 'list'] as const,
  list: (filters: CourseFilters) => [...courseKeys.lists(), filters] as const,
  detail: (id: number) => [...courseKeys.all, 'detail', id] as const,
};

export function useCourses(filters: CourseFilters) {
  return useQuery({ queryKey: courseKeys.list(filters), queryFn: () => fetchCourses(filters) });
}
```

Every variable that changes the result is in the key. The hierarchy allows wide (`all`) or narrow (`detail(id)`) invalidation.

### Mutations invalidate in `data-access`, not in the component

```ts
export function usePublishCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: publishCourse,
    onSuccess: (course) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.setQueryData(courseKeys.detail(course.id), course);
    },
  });
}
```

A Server Component page that shows the mutated data is refreshed with `router.refresh()` after success, in the same hook.

### Screen hook (*view model*) in a journey with behaviour

```ts
// enrollments/feature-enrollment/use-enrollment-flow.ts
export function useEnrollmentFlow(courseId: number) {
  const router = useRouter();
  const create = useCreateEnrollment();               // data-access of enrollments
  const course = useCourse(courseId);                 // data-access of courses
  const form = useForm<EnrollmentForm>({ resolver: zodResolver(enrollmentFormSchema) });

  const confirm = form.handleSubmit((values) =>
    create.mutate(toEnrollmentPayload(courseId, values), {
      onSuccess: () => router.push(enrollmentSteps.done.path()),
    }),
  );
  return { course, form, confirm, isSending: create.isPending };
}
```

The step components only draw what the hook delivers. The hook is tested with the TanStack Query client and a stubbed API, without a DOM. On a simple screen (list, detail), a screen hook is ceremony: the page uses `data-access` directly.

### Forms: schema and payload apart from the screen

```ts
// courses/data-access/schema.ts
export const courseFormSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título').max(120),
  description: z.string().trim().optional(),
});
export type CourseForm = z.infer<typeof courseFormSchema>;

export function toCoursePayload(form: CourseForm): CreateCoursePayload {
  return { title: form.title, description: form.description || undefined };
}
```

The schema mirrors the backend DTO (format and size); the business refusal comes from the API. `toCoursePayload` is pure and tested.

### Server cache only with measured pain

A server `fetch` without `revalidate` (`no-store`) is the default. Response caching comes with measured slowness **and** an invalidation rule defined with it. Without that, stale data comes back after a mutation.

## 4. Checklist

- [ ] The page is born a Server Component, and `"use client"` is only on the smallest interactive component?
- [ ] Server data on the client goes through TanStack Query, never `useState` + `useEffect` or a global store?
- [ ] Each resource has a key factory in its `data-access`, and every variable that changes the result is in the key?
- [ ] A journey with behaviour has its screen hook in the `feature`, tested without rendering?
- [ ] Invalidation lives in the mutation hook, targeting the owner's keys?
- [ ] Forms use the zod of `schema.ts`, and the payload comes out of a tested pure function?
- [ ] The global store holds only interface state that crosses screens?
- [ ] No server response cache without a measurement and an invalidation rule?

## 5. Cross-links

- Filter, search and page in the URL: `urls-and-routes.md`.
- Composing two owners in a hook: `boundaries.md`.
- Loading, empty and error for each read: `errors-and-feedback.md`.
