# Boundaries

## Principle

Imports are limited along three axes: **platform**, **type** and **scope**. The rules are written so that a linter can enforce them (with Nx, `@nx/enforce-module-boundaries` over project tags), and each one is proven by firing it against a violation before it is adopted. Lint runs at `error`, never `warn`.

## Why

A boundary that only review watches decays. A shared file that imports React Native in a package the web app also uses breaks the web build. A UI component that fetches data cannot be reused or tested. Boundaries make the arrangement survive turnover.

## By platform

| From | May import |
|---|---|
| `platform:mobile` | `platform:mobile`, `platform:agnostic` |
| `platform:web` | `platform:web`, `platform:agnostic` |
| `platform:agnostic` | `platform:agnostic` only |

**May cross between web and mobile:**

- the published contract package (types and OpenAPI document, no runtime);
- pure utilities that touch no React, DOM, React Native, network, storage, cache or environment.

**Never shared:** UI, navigation, local authentication, the configured HTTP client, query keys and cache, hooks, forms, features and view models, global state, persistence, analytics, crash reporting, business rules.

## By type

| Type | May import |
|---|---|
| `feature` | `ui`, `data-access`, `util`, platform interfaces; **never another `feature`** |
| `ui` | `ui`, `util` |
| `data-access` | `data-access` of the same scope and of `shared`, `util` |
| `util` | `util` |
| `platform` | `util`; knows no domain |

A block reused by two journeys goes down to `ui` plus `data-access`, and each journey assembles it.

## By scope

- `feature` and `ui` may use `data-access` and `ui` of other scopes, because a journey composes resources.
- `data-access` uses only its own scope and `shared`: **one cache key per resource, one owner**.
- `shared` imports no scope.
- No cycles. No `index.ts` barrel per folder.

The "feature composes scopes, data-access does not" rule is written with an `allSourceTags` constraint per scope (see `../../frontend-modules/reference/nx-workspace.md`).

## Numbered violations

| ID | Violation |
|---|---|
| MM-02.1 | a `feature` imports another `feature` |
| MM-02.2 | a `data-access` imports another scope's `data-access` |
| MM-02.3 | a `ui` imports `data-access`, `feature` or `platform` |
| MM-02.4 | a `util` imports anything but `util` |
| MM-02.5 | `shared` imports a scope |
| MM-02.6 | a platform adapter imports domain code |
| MM-02.7 | mobile code imports web code (or a `platform:web` project) |
| MM-02.8 | a neutral utility imports React Native, DOM, network, storage or cache |
| MM-02.9 | an import cycle or an `index.ts` barrel |

## Example

Violation of MM-02.3 (a UI component fetching data):

```tsx
// enrollments/ui/enrollment-pass-card.tsx
import { useEnrollmentPass } from '../data-access/enrollments.queries'; // MM-02.3

export function EnrollmentPassCard({ id }: { id: string }) {
  const { data } = useEnrollmentPass(id);
  return <Text>{data?.courseTitle}</Text>;
}
```

Conformant: the `feature` fetches and hands props down.

```tsx
export function EnrollmentPassCard({ courseTitle, qrPayload, validUntil }: Props) {
  return <View>{/* presents only */}</View>;
}
```

## Checklist

- MM-02.1 to MM-02.9 as numbered above, each firing against its fixture;
- no tag-less project, so no import escapes the rules (MM-10.4);
- lint at `error`;
- a documented exception carries its reason (`TODO(<axis>): <reason>`).

## Cross-links

- Equivalent web rules: `../../frontend-modules/reference/boundaries.md`.
- Tags and `depConstraints` configuration: `../../frontend-modules/reference/nx-workspace.md`.
- Anatomy: [`workspace-and-anatomy.md`](workspace-and-anatomy.md).

## Sources

- [Nx module boundaries](https://nx.dev/docs/features/enforce-module-boundaries)
- [Nx project graph](https://nx.dev/docs/features/explore-graph)
