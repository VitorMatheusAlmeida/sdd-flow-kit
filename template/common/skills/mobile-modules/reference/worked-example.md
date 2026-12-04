# Worked example

## Principle

Every example in this skill comes from **one fictional set**: **courses, lessons and enrollments**, with integer ids (`number` in the app). A student browses the catalogue, enrols, follows the lessons of an enrollment and marks a lesson as completed. To show the device side, the fictional spec also asks for three optional capabilities: **opening a course from a printed code** (camera), **a notification when a lesson is published** (push) and **reading the lessons of an enrollment offline**. A real product decides its own; the shape is what this example teaches.

The product is in pt-BR, so route segments and screen texts are in Portuguese; identifiers are in English.

## Why

An agent copies examples more strongly than it obeys text. One shared example keeps rules and examples in agreement and leaves the project's code where it belongs: measured, never copied. Read it in order: API, tree, a route, a journey, the data layer, the UI, the device drivers, offline, tests.

## 1. The API this app consumes

| Route | Owner (API resource) | Used by |
|---|---|---|
| `GET /courses`, `GET /courses/:id` | `courses` | `courses/feature-catalog` |
| `POST /enrollments` | `enrollments` | `enrollments/feature-enrollment` |
| `GET /enrollments/:id/lessons` → lessons with `completed` and `canComplete` | `enrollments` | `enrollments/feature-learning` |
| `POST /enrollments/:id/completed-lessons` with `{ lessonId }` | `enrollments` | `enrollments/feature-learning` |
| `GET /enrollments/:id/offline-content` → `{ lessons, removedLessonIds, expiresAt }` | `enrollments` | offline sync |
| `POST /devices/push-tokens`, `DELETE /devices/push-tokens/:token` | `devices` | `notifications/data-access` |

The API decides if an enrollment is allowed and at what price, if a lesson can be completed, until when offline content is valid, and what each refusal message says. The app shows the result. When a screen needs something no route gives, the spec asks the API for it; the app does not compute it.

## 2. The tree

```text
src/
├── app/
│   ├── _layout.tsx                                     providers, session gate, notification handler
│   ├── ler-codigo.tsx                                  → ScanCourseCodeScreen
│   └── (tabs)/
│       ├── cursos/index.tsx                            → CourseCatalogScreen
│       ├── cursos/[courseId]/index.tsx                 → CourseDetailScreen
│       ├── cursos/[courseId]/inscricao.tsx             → EnrollmentScreen
│       ├── matriculas/[enrollmentId]/aulas.tsx         → LessonsScreen
│       └── conta/index.tsx                             → AccountScreen (sign out)
├── courses/{feature-catalog,feature-code-scan,data-access,ui,util}/
├── enrollments/{feature-enrollment,feature-learning,data-access,ui}/
├── notifications/data-access/                          device registration with the API
├── account/feature-sign-out/                           area scope: composes the logout
└── shared/
    ├── data-access/api/{client.ts,errors.ts,session.ts,generated/}
    ├── platform/{camera,notifications,secure-storage,local-database,connectivity}/
    ├── ui/
    └── util/app-links.ts                               allowlisted app links, pure
```

## 3. Route as shell

```tsx
// src/app/(tabs)/matriculas/[enrollmentId]/aulas.tsx
import { useLocalSearchParams } from 'expo-router';
import { LessonsScreen } from '@/enrollments/feature-learning/lessons-screen';

export default function Page() {
  return <LessonsScreen params={useLocalSearchParams()} />;   // raw params; the feature validates
}
```

## 4. Journey: lessons of an enrollment

```ts
// enrollments/feature-learning/lessons-params.ts
export const lessonsParams = z.object({ enrollmentId: z.coerce.number().int().positive() });
```

```ts
// enrollments/data-access/enrollments.keys.ts: the only owner of these keys
export const enrollmentKeys = {
  all: ['enrollments'] as const,
  detail: (id: number) => [...enrollmentKeys.all, 'detail', id] as const,
  lessons: (id: number) => [...enrollmentKeys.detail(id), 'lessons'] as const,
};

// enrollments/data-access/enrollments.queries.ts
export const useLessons = (enrollmentId: number, { enabled = true } = {}) =>
  useQuery({ queryKey: enrollmentKeys.lessons(enrollmentId), queryFn: () => enrollmentsApi.getLessons(enrollmentId), enabled });

export const useCompleteLesson = (enrollmentId: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lessonId: number) => enrollmentsApi.completeLesson(enrollmentId, lessonId),
    onSuccess: () => qc.invalidateQueries({ queryKey: enrollmentKeys.lessons(enrollmentId) }),
  });
};
```

```ts
// enrollments/feature-learning/use-lessons-screen.ts   (view model)
export function useLessonsScreen(enrollmentId: number) {
  const { isOnline } = useConnectivity();                                   // shared/platform/connectivity
  const live = useLessons(enrollmentId, { enabled: isOnline });
  const saved = useOfflineLessons(enrollmentId, { enabled: !isOnline });   // same Lesson type, from SQLite
  const complete = useCompleteLesson(enrollmentId);

  if (isOnline) {
    // an API refusal (403, 404) is an error state: never fall back to offline content
    return { mode: 'online' as const, lessons: live.data, isLoading: live.isPending, error: live.error, retry: live.refetch,
             complete: complete.mutate, completingId: complete.isPending ? complete.variables : undefined };
  }
  return { mode: 'offline' as const, lessons: saved.data?.status === 'available' ? saved.data.lessons : undefined,
           isLoading: saved.isPending, complete: undefined };              // writes fail closed without network
}
```

```tsx
// enrollments/feature-learning/lessons-screen.tsx
export function LessonsScreen({ params }: { params: unknown }) {
  const parsed = lessonsParams.safeParse(params);
  if (!parsed.success) return <InvalidLink />;
  return <Lessons enrollmentId={parsed.data.enrollmentId} />;
}

function Lessons({ enrollmentId }: { enrollmentId: number }) {
  const vm = useLessonsScreen(enrollmentId);
  if (vm.isLoading) return <Loading />;
  if (vm.mode === 'online' && vm.error) return <ErrorState message={toUserMessage(vm.error)} onRetry={vm.retry} />;
  if (vm.mode === 'offline' && !vm.lessons) return <OfflineUnavailable />;
  if (!vm.lessons?.length) return <EmptyState action="Ver cursos" />;
  return vm.lessons.map((lesson) => (
    <LessonRow
      key={lesson.id}
      title={lesson.title}
      durationLabel={formatDuration(lesson.durationMinutes)}
      completed={lesson.completed}
      onComplete={vm.complete && lesson.canComplete ? () => vm.complete(lesson.id) : undefined}
      pending={vm.mode === 'online' && vm.completingId === lesson.id}
    />
  ));
}
```

`LessonRow` (`enrollments/ui/lesson-row.tsx`) renders props only. `canComplete` comes from the API; the app never deduces it from the order of lessons.

## 5. Journey: enrollment without a local rule

```ts
// enrollments/data-access/enrollments.mutations.ts
export const useCreateEnrollment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEnrollmentInput) => enrollmentsApi.create(input),   // price, availability, refusals: the API
    onSuccess: () => qc.invalidateQueries({ queryKey: enrollmentKeys.all }),
  });
};

// enrollments/feature-enrollment/use-enrollment.ts
export function useEnrollment(courseId: number) {
  const form = useForm<EnrollmentForm>({ resolver: zodResolver(enrollmentFormSchema) });   // format only
  const create = useCreateEnrollment();
  const submit = form.handleSubmit((v) => create.mutate(toCreateEnrollmentInput(courseId, v)));   // pure, tested
  return { form, submit, pending: create.isPending, message: create.error && toUserMessage(create.error) };
}
```

The app never calculates a price or decides eligibility. The submit button is disabled while pending.

## 6. Journey: opening a course from a printed code

```ts
// shared/platform/camera/code-scanner.ts   (driver: device terms only)
export type CameraPermission = 'granted' | 'denied' | 'restricted' | 'undetermined';
export interface CodeScanner {
  permission(): Promise<CameraPermission>;
  request(): Promise<CameraPermission>;
}

// courses/feature-code-scan/use-code-scan.ts
export function useCodeScan(scanner: CodeScanner, openCourse: (courseId: number) => void) {
  const [state, setState] = useState<'idle' | 'denied' | 'restricted' | 'scanning' | 'done'>('idle');

  async function start() {
    const current = await scanner.permission();
    const p = current === 'undetermined' ? await scanner.request() : current;
    setState(p === 'granted' ? 'scanning' : p === 'restricted' ? 'restricted' : 'denied');   // journey states
  }

  function onRead(raw: string) {
    if (state !== 'scanning') return;                 // the camera reports the same code many times per second
    const target = parseAppLink(raw);                 // shared/util: length, allowlisted host and path, schema
    if (target?.kind !== 'course') return;            // anything else is ignored; keep scanning
    setState('done');
    openCourse(target.courseId);                      // the course is fetched with the session; the API authorises
  }
  return { state, start, onRead };
}
```

On `denied`, the screen offers **"Buscar curso"** (the catalogue search) and a link to system Settings.

## 7. Push

```ts
// shared/platform/notifications/notifications.ts   (driver)
export interface Notifications {
  permission(): Promise<'granted' | 'denied' | 'undetermined'>;
  request(): Promise<'granted' | 'denied'>;
  deviceToken(): Promise<string>;
  onOpen(handler: (data: unknown) => void): () => void;
}

// notifications/data-access/device-registration.ts   (the business meaning)
export async function registerDevice(notifications: Notifications) {
  const token = await notifications.deviceToken();
  await http.post('/devices/push-tokens', { token });          // after opt-in and sign-in
  return token;
}
export const unregisterDevice = (token: string) => http.delete(`/devices/push-tokens/${encodeURIComponent(token)}`);

// app/_layout.tsx: the handler opens a route from an allowlisted path only
notifications.onOpen((data) => {
  const target = parseAppLink(data);                          // payload: generic text + { path: '/matriculas/42/aulas' }
  if (target?.kind === 'lessons') router.push({ pathname: '/matriculas/[enrollmentId]/aulas', params: { enrollmentId: target.enrollmentId } });
});
```

The lessons are fetched with the session after the app opens; the payload carries no content.

## 8. Offline lessons and logout

```ts
// enrollments/data-access/offline-lessons.store.ts
export async function syncOfflineLessons(db: LocalDatabase, enrollmentId: number) {
  const pkg = await enrollmentsApi.getOfflineContent(enrollmentId);    // lessons, removedLessonIds, expiresAt
  await db.transaction(async (tx) => {
    await removeLessons(tx, pkg.removedLessonIds);                     // removals applied atomically
    for (const lesson of pkg.lessons) await saveLesson(tx, enrollmentId, lesson, pkg.expiresAt);
  });
}
```

```ts
// account/feature-sign-out/use-sign-out.ts: composes the logout of every scope
export function useSignOut(deps: { localDatabase: LocalDatabase }) {
  return async function signOut(accountId: string, pushToken?: string) {
    if (pushToken) await unregisterDevice(pushToken).catch(reportTechnicalError);   // best effort, never blocks logout
    await deps.localDatabase.removeNamespace(accountId);                          // offline data of every scope
    await session.signOut();                                                       // shared/data-access/api
  };
}
```

## 9. Tests

| Level | Example |
|---|---|
| Unit | `toCreateEnrollmentInput`, `parseAppLink`, `lessonsParams`, offline read with `expiresAt` in the past |
| Component | `LessonRow` with a long title at the largest font; `OfflineUnavailable`; `ErrorState` |
| View model | `useLessonsScreen` online with a 403 shows the error, never the offline list; `useCodeScan` ignores repeated reads |
| Native integration | SecureStore round trip; SQLite migration; backup excludes the private database (release build, device) |
| E2E (Maestro) | enrol, open the lessons, complete a lesson, deny the camera and search instead, sign out erases offline data |

## Checklist

- the tree matches `module-anatomy.md`;
- the route is a shell, the feature validates its params, the journey has a view model, `ui` renders props only;
- the enrollment and the completion decide nothing locally;
- drivers speak device terms; the business meaning lives in `data-access` or `feature`;
- the offline sync is transactional and erased at logout;
- the example uses no name, route or class from a real product.

## Cross-links

- [`module-anatomy.md`](module-anatomy.md), [`boundaries.md`](boundaries.md), [`data-and-state.md`](data-and-state.md), [`device-capabilities.md`](device-capabilities.md), [`offline-and-storage.md`](offline-and-storage.md), [`testing-and-release.md`](testing-and-release.md).
