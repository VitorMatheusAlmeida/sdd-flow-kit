# Worked example

## Principle

Every example in this skill comes from **one fictional set**, the same domain as the sibling skills: **courses, lessons and enrollments**, plus **conversations**. An active enrollment delivers a **pass with a QR code** and a `validUntil`; staff **check in** a learner; changes produce **push notifications**; enrolled learners **chat**; only the pass and minimal data go **offline**. The product is in pt-BR, so route segments and screen texts are in Portuguese; identifiers are in English.

## Why

One shared example removes the temptation to copy a real screen as a model. It is a reading order: API, tree, a route, a journey, the data layer, the UI, the device adapters, offline, tests.

## 1. The API this app consumes

| Route | Owner (API module) | Contract | Used by |
|---|---|---|---|
| `GET /courses` | `courses` | `api-contract` 3.x | `feature-catalog` |
| `GET /courses/:id` | `courses` | 3.x | `feature-catalog` |
| `POST /enrollments` | `enrollments` | 3.x | `feature-purchase` |
| `GET /enrollments/:id/pass` | `enrollments` | 3.x | `feature-pass` |
| `POST /enrollments/:id/check-in` | `enrollments` | 3.x | `feature-check-in` |
| `GET /enrollments/offline-package` | `enrollments` | 3.x (returns `validUntil`) | offline sync |
| `GET /conversations/:id/messages` | `conversations` | 3.x | `feature-chat` |
| `POST /devices/push-token`, `DELETE /devices/push-token` | `devices` | 3.x | notifications adapter |

The API decides if a purchase is allowed, if a pass is active, if a check-in is valid and what the refusal message says. The app shows the result.

## 2. The tree

```text
apps/mobile/src/
├── app/
│   ├── _layout.tsx                              providers, session gate
│   └── (tabs)/
│       ├── cursos/index.tsx                     → CourseCatalogScreen
│       ├── cursos/[id].tsx                      → CourseDetailScreen
│       ├── matriculas/[id]/passe.tsx            → EnrollmentPassScreen
│       ├── matriculas/[id]/check-in.tsx         → CheckInScreen
│       └── conversas/[id].tsx                   → ChatScreen
├── courses/{feature-catalog,data-access,ui,util}/
├── enrollments/{feature-purchase,feature-pass,feature-check-in,data-access,ui,util}/
├── conversations/{feature-chat,data-access,ui}/
└── shared/
    ├── data-access/api/{client.ts,errors.ts,session.ts}
    ├── platform/{camera,connectivity,notifications,secure-storage,private-files}/
    ├── ui/ · util/
```

## 3. Route as shell

```tsx
// src/app/(tabs)/matriculas/[id]/passe.tsx
import { useLocalSearchParams } from 'expo-router';
import { EnrollmentPassScreen } from '@/enrollments/feature-pass/enrollment-pass-screen';

export default function Page() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EnrollmentPassScreen id={id} />;
}
```

## 4. Journey: enrollment pass and QR

```ts
// enrollments/data-access/enrollments.keys.ts
export const enrollmentKeys = {
  all: ['enrollments'] as const,
  detail: (id: string) => [...enrollmentKeys.all, 'detail', id] as const,
  pass: (id: string) => [...enrollmentKeys.detail(id), 'pass'] as const,
};

// enrollments/data-access/enrollments.queries.ts
export const useEnrollmentPass = (id: string) =>
  useQuery({ queryKey: enrollmentKeys.pass(id), queryFn: () => enrollmentsApi.getPass(id) });
```

```ts
// enrollments/feature-pass/use-enrollment-pass.ts   (view model)
export function useEnrollmentPassScreen(id: string) {
  const online = useConnectivity();
  const live = useEnrollmentPass(id);
  const offline = useOfflinePass(id);                 // enrollments/data-access, SQLite-backed
  const source = online && live.data ? live.data : offline.data;
  return { source, isLoading: live.isPending && offline.isPending, error: live.error, retry: live.refetch };
}
```

```tsx
// enrollments/feature-pass/enrollment-pass-screen.tsx
export function EnrollmentPassScreen({ id }: { id: string }) {
  const vm = useEnrollmentPassScreen(id);
  if (vm.isLoading) return <Loading />;
  if (!vm.source) return <ErrorState message={toUserMessage(vm.error)} onRetry={vm.retry} />;
  if (vm.source.status === 'blocked') return <PassBlocked reason={vm.source.reasonLabel} />;
  return (
    <EnrollmentPassCard
      courseTitle={vm.source.courseTitle}
      qrPayload={vm.source.qrPayload}
      validUntilLabel={formatValidUntil(vm.source.validUntil)}
    />
  );
}
```

The card (`enrollments/ui/enrollment-pass-card.tsx`) renders props only. It does not know how the QR was fetched (see [`components-accessibility-and-performance.md`](components-accessibility-and-performance.md)).

## 5. Journey: purchase without a local rule

```ts
// enrollments/data-access/enrollments.mutations.ts
export const usePurchaseEnrollment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PurchaseInput) => enrollmentsApi.create(input),   // price, availability and refusals: the API
    onSuccess: () => qc.invalidateQueries({ queryKey: enrollmentKeys.all }),
  });
};

// enrollments/feature-purchase/use-purchase.ts
export function usePurchase(courseId: string) {
  const form = useForm<PurchaseForm>({ resolver: zodResolver(purchaseFormSchema) });  // format only
  const purchase = usePurchaseEnrollment();
  const submit = form.handleSubmit((v) => purchase.mutate(toPurchaseInput(courseId, v))); // pure, tested
  return { form, submit, pending: purchase.isPending, message: purchase.error && toUserMessage(purchase.error) };
}
```

The app never calculates a price or decides eligibility. The submit button is disabled while pending.

## 6. Journey: check-in with the camera

```ts
// shared/platform/camera/scanner.ts   (interface; implementations in scanner.ios.ts and scanner.android.ts)
export interface QrScanner {
  permission(): Promise<PermissionState>;
  request(): Promise<PermissionState>;
}

// enrollments/feature-check-in/use-check-in.ts
export function useCheckIn(scanner: QrScanner) {
  const checkIn = useCheckInMutation();
  const [state, setState] = useState<'idle' | 'asking' | 'denied' | 'scanning'>('idle');

  async function start() {
    const p = (await scanner.permission()) === 'granted' ? 'granted' : await scanner.request();
    setState(p === 'granted' ? 'scanning' : 'denied');          // denied is a journey state
  }

  function onRead(raw: string) {
    const parsed = parseQr(raw);                                 // length, format, version; hostile input
    if (parsed.ok) checkIn.mutate({ code: parsed.code });        // the API decides if it is valid
  }
  return { state, start, onRead, result: checkIn.data, message: checkIn.error && toUserMessage(checkIn.error) };
}
```

On `denied`, the screen offers **"Digitar código"** and a link to system Settings.

## 7. Push

```ts
// shared/platform/notifications/push.ts
export async function registerPushToken(account: string) { /* after opt-in and sign-in */ }
export async function removePushToken(account: string) { /* called at logout */ }

// the handler opens a route from an opaque id only
const target = parseOpenPassLink(notification.data);            // schema-validated, allowlisted
if (target) router.push({ pathname: '/matriculas/[id]/passe', params: { id: target.enrollmentId } });
```

The payload has generic text and an id. The pass is fetched with the session after the app opens.

## 8. Chat

`conversations/feature-chat` uses a WebSocket client from `conversations/data-access`, with its own keys and reconnect. Messages are **never** saved to the offline package.

## 9. Offline pass

```ts
// enrollments/data-access/offline-sync.ts
export async function syncOfflinePackage(account: string) {
  const pkg = await enrollmentsApi.getOfflinePackage();           // includes validUntil per pass
  const db = await openAccountDb(account);
  await db.withTransactionAsync(async () => {
    await removeRevoked(db, pkg.revokedIds);                      // revocation applied atomically
    for (const pass of pkg.passes) await savePass(db, pass);      // essential package only
  });
}
// logout and account switch:
await wipeAccount(account);
await removePushToken(account);
```

See [`offline-and-storage.md`](offline-and-storage.md) for the twelve cases.

## 10. Tests

| Level | Example |
|---|---|
| Unit | `toPurchaseInput`, `parseQr`, `readPass` with `validUntil` in the past |
| Component | `EnrollmentPassCard` with a long title at the largest font; `PassBlocked`; `ErrorState` |
| Native integration | SecureStore round trip; SQLite migration; backup excludes the private database (release build, device) |
| E2E (Maestro) | purchase, open pass, deny the camera and type a code, sign out erases the offline pass |

## Checklist

- the tree matches `reference/workspace-and-anatomy.md`;
- the route is a shell, the journey has a view model, the card renders props only;
- the purchase and the check-in decide nothing locally;
- the offline package is transactional and erased at logout;
- the example uses no name, route or class from a real product.

## Cross-links

- [`workspace-and-anatomy.md`](workspace-and-anatomy.md), [`boundaries.md`](boundaries.md), [`data-and-state.md`](data-and-state.md), [`device-capabilities.md`](device-capabilities.md), [`offline-and-storage.md`](offline-and-storage.md), [`testing-and-release.md`](testing-and-release.md).
- Web version of the same domain: `../../frontend-modules/reference/worked-example.md`.
