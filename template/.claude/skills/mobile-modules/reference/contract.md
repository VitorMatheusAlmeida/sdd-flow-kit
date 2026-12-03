# Contract with the API

## Principle

The API is the authority on business rules, permissions, state and refusal messages. The app's types are **generated from the API's OpenAPI document**, never written by hand, and only the data layer imports them. What is specific to mobile is time: **an installed version stays in users' pockets for months**, so the app must keep working while the API moves on.

## Why

A web deploy replaces every client at once; a store release does not. A response typed by hand drifts silently, and a rule copied into the app becomes a bug no deploy can reach. Generated types make a changed route a compile error; tolerant reading and an update screen make an old version fail gracefully.

## Rules

- **Types generated from OpenAPI** (MM-03.2), into `shared/data-access/api/generated/` (or a neutral package when a web app shares them). Regenerating after an API change shows, through type errors, what to adapt. A generated file is never edited.
- **Only the data layer imports them** (MM-03.3): `shared/data-access/api` (the single HTTP client: base URL, authentication header, refresh, client version header, error filter) and each scope's `data-access`. `feature` and `ui` receive already-shaped data.
- **Permission and action state is read ready-made** (MM-03.1): `canComplete`, `canEnroll`, a stage. Never deduced on the device from other fields.
- **Tolerant reading** (MM-03.4): unknown fields are ignored and every `switch` over an enum has a fallback branch.
- **Unsupported version** (MM-03.5): the HTTP client sends the app version; when the API rejects it, the app shows a blocking update screen with a clear message and a store link, never a generic error. Which versions are supported is a project decision taken on the API side.
- **A gap is a request to the API.** When a screen needs data no route gives, the spec asks for the route; the app does not compute it.

## Example

```ts
// enrollments/data-access/enrollments.api.ts
import type { paths } from '@/shared/data-access/api/generated/schema';
import { http } from '@/shared/data-access/api/client';

type Lessons = paths['/enrollments/{id}/lessons']['get']['responses']['200']['content']['application/json'];

export const getLessons = (enrollmentId: number): Promise<Lessons> =>
  http.get(`/enrollments/${enrollmentId}/lessons`);
```

```ts
// enrollments/util/lesson-status-label.ts: tolerant to a status this installed version does not know
export function lessonStatusLabel(status: string) {
  switch (status) {
    case 'AVAILABLE': return 'Disponível';
    case 'LOCKED': return 'Bloqueada';
    default: return 'Indisponível';
  }
}
```

## Checklist

- MM-03.1 permissions and states are read from the API, not deduced;
- MM-03.2 types are generated from OpenAPI, with no hand-written duplicate;
- MM-03.3 only the data layer imports the generated types and the HTTP client;
- MM-03.4 unknown fields and enum values are tolerated;
- MM-03.5 an unsupported-version answer leads to the update screen.

## Sources

- [openapi-typescript](https://openapi-ts.dev/)
- [Semantic Versioning 2.0](https://semver.org/)
