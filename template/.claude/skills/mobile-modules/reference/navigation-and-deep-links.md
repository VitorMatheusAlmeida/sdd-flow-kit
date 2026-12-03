# Navigation and deep links

## Principle

Routes are files under `src/app` (Expo Router) and are **shells**. The **identity of the resource lives in the path**; **shareable state** (filter, sort, tab) lives in query params read through a schema; **transient state** (open modal, selected row, a form in progress) never goes in the route. Every parameter that comes from outside the app, from a link, a push notification or a QR code, is **untrusted input**.

## Why

A route that carries logic or trusts its parameters becomes an authorisation hole: anyone can craft a link. A route that stores transient state breaks back navigation and cannot be restored.

## Rules

- **Identity in the path:** `/matriculas/[id]/passe`. The id selects the resource; the API decides if this user may see it.
- **Parameters validated by schema** (Zod) in the route's `feature`, with defaults. A parse failure shows the not-found or invalid-link screen, never a crash.
- **No lists of ids in the URL** and no sensitive data. A label of another resource comes from the route payload, from an options route, or from a batch call.
- **Links that open the app** use **Universal Links (iOS) and App Links (Android)**, verified with the association files (`apple-app-site-association`, `assetlinks.json`). A custom scheme alone is not enough, because any app can claim it.
- **An allowlist** of hosts and paths that the app opens. Anything else is ignored or sent to the browser.
- **A route opened from a push notification** carries an **opaque identifier** only. After opening, the app **fetches the content with the user's authenticated session** and the API re-authorises. A link never grants access.
- **Cold start, warm start and logged-out start** each resolve the same target: unauthenticated users go to sign-in and then to the original target.
- **Focus management:** after navigation or a modal closes, focus returns to a meaningful element (see [`components-accessibility-and-performance.md`](components-accessibility-and-performance.md)).

## Example

```tsx
// src/app/(tabs)/matriculas/[id]/passe.tsx   (a shell)
import { useLocalSearchParams } from 'expo-router';
import { EnrollmentPassScreen } from '@/enrollments/feature-pass/enrollment-pass-screen';

export default function Page() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EnrollmentPassScreen id={id} />;
}
```

```ts
// enrollments/feature-pass/pass-params.ts
import { z } from 'zod';

export const passParams = z.object({ id: z.string().uuid() });
export const parsePassParams = (raw: unknown) => passParams.safeParse(raw);
```

```ts
// push handler: opaque id only, content is fetched after the app opens
const target = parseOpenPassLink(response.notification.request.content.data); // allowlisted, schema-validated
if (target) router.push({ pathname: '/matriculas/[id]/passe', params: { id: target.enrollmentId } });
```

## Checklist

- MM-04.1 the resource identity is in the path and route files are shells;
- MM-04.2 every external parameter is validated by a schema with a safe failure;
- MM-04.3 transient state is not in the route;
- MM-04.4 links open the app through verified Universal Links and App Links;
- MM-04.5 a route opened from a push or link re-authorises through the API;
- MM-04.6 hosts and paths the app opens come from an allowlist.

## Cross-links

- Web counterpart: `../../frontend-modules/reference/urls-and-routes.md`.
- Push payloads and permissions: [`device-capabilities.md`](device-capabilities.md).
- Hostile input: [`security.md`](security.md).

## Sources

- [Expo Router](https://docs.expo.dev/router/introduction/)
- [Expo linking](https://docs.expo.dev/linking/overview/)
- [Android App Links](https://developer.android.com/training/app-links/verify-applinks)
- [APNs registration](https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns)
