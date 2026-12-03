# Navigation and deep links

## Principle

Routes are files under `src/app` (Expo Router) and are **shells**. The **identity of the resource lives in the path**; **shareable state** (filter, sort, tab) lives in query params read through a schema; **transient state** (open modal, selected row, a form in progress) never goes in the route. Every parameter that comes from outside the app, from a link, a push notification or a scanned code, is **untrusted input**.

## Why

A route that carries logic or trusts its parameters becomes an authorisation hole: anyone can craft a link. A route that stores transient state breaks back navigation and cannot be restored.

## Rules

- **Identity in the path:** `/matriculas/[enrollmentId]/aulas`. The id selects the resource; the API decides if this user may see it.
- **Parameters validated by schema** (Zod) in the route's `feature`, with defaults. A parse failure shows the not-found or invalid-link screen, never a crash. The route file passes the raw params.
- **No lists of ids in the URL** and no sensitive data.
- **Links that open the app** use **Universal Links (iOS) and App Links (Android)**, verified with the association files (`apple-app-site-association`, `assetlinks.json`). A custom scheme alone is not enough, because any app can claim it.
- **One allowlist** of hosts and paths the app opens, in a pure parser (`shared/util/app-links.ts`) used by links, push and scanned codes alike. Anything else is ignored or sent to the browser.
- **A route opened from a push or a link** carries an **opaque identifier** only. After opening, the app **fetches the content with the user's session** and the API re-authorises. A link never grants access.
- **Cold start, warm start and logged-out start** resolve the same target: an unauthenticated user goes to sign-in and then to the original target.
- **Focus** returns to a meaningful element after navigation or after a modal closes.

## Example

```tsx
// src/app/(tabs)/matriculas/[enrollmentId]/aulas.tsx   (a shell)
export default function Page() {
  return <LessonsScreen params={useLocalSearchParams()} />;
}
```

```ts
// shared/util/app-links.ts: the single allowlist, pure
const HOST = 'cursos.example.com';
const id = z.coerce.number().int().positive();

export function parseAppLink(input: unknown) {
  const raw = typeof input === 'string' ? input : (input as { path?: unknown } | null)?.path;
  if (typeof raw !== 'string' || raw.length > 200) return null;
  const url = URL.canParse(raw) ? new URL(raw) : new URL(raw, `https://${HOST}`);
  if (url.host !== HOST) return null;
  let m = url.pathname.match(/^\/cursos\/([^/]+)$/);
  if (m && id.safeParse(m[1]).success) return { kind: 'course' as const, courseId: Number(m[1]) };
  m = url.pathname.match(/^\/matriculas\/([^/]+)\/aulas$/);
  if (m && id.safeParse(m[1]).success) return { kind: 'lessons' as const, enrollmentId: Number(m[1]) };
  return null;
}
```

## Checklist

- MM-04.1 the resource identity is in the path and route files are shells;
- MM-04.2 every external parameter is validated by a schema with a safe failure;
- MM-04.3 transient state is not in the route;
- MM-04.4 links open the app through verified Universal Links and App Links;
- MM-04.5 a route opened from a push or link re-authorises through the API;
- MM-04.6 hosts and paths the app opens come from one allowlist.

## Sources

- [Expo Router](https://docs.expo.dev/router/introduction/)
- [Expo linking](https://docs.expo.dev/linking/overview/)
- [Android App Links](https://developer.android.com/training/app-links/verify-applinks)
- [Apple Universal Links](https://developer.apple.com/documentation/xcode/supporting-universal-links-in-your-app)
