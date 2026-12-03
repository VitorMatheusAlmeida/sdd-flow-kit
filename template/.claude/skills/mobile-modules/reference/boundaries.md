# Boundaries

## Principle

Imports are limited along two axes, **type** and **scope**, and enforced by lint at `error`. Each rule is proven by firing it against a violation before it is adopted. A boundary that only review watches decays.

## Why

A UI component that fetches data cannot be reused or tested. A `data-access` that reads another scope's cache creates a second owner for the same key. A driver that knows a resource turns shared code into a hidden dependency of one journey.

## By type

| Type | May import |
|---|---|
| `app` | `feature`, `ui`, `util` |
| `feature` | `ui`, `data-access`, `util`, `platform`; **never another `feature`** |
| `ui` | `ui`, `util` |
| `data-access` | `data-access` of the same scope and of `shared`, `util`, `platform` |
| `util` | `util` of the same scope and of `shared` |
| `platform` | `util` of `shared`; knows no domain and no HTTP client |

A block reused by two journeys goes down to `ui` plus `data-access`, and each journey assembles it.

## By scope

- `feature` and `ui` may use `data-access` and `ui` of other scopes, because a journey composes resources.
- `data-access` uses only its own scope and `shared`: **one cache key per resource, one owner**.
- `shared` imports no scope.
- No cycles. No `index.ts` barrel per folder.

## Configuration (`eslint-plugin-boundaries`)

```js
// eslint.config.mjs (excerpt)
settings: {
  'boundaries/elements': [
    { type: 'app', pattern: 'src/app/**' },
    { type: 'platform', pattern: 'src/shared/platform/*/**', capture: ['capability'] },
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
      { from: 'feature', allow: ['ui', 'data-access', 'util', 'platform'] },
      { from: 'ui', allow: ['ui', 'util'] },
      { from: 'data-access', allow: [['data-access', { scope: '${from.scope}' }], ['data-access', { scope: 'shared' }], 'util', 'platform'] },
      { from: 'util', allow: [['util', { scope: '${from.scope}' }], ['util', { scope: 'shared' }]] },
      { from: 'platform', allow: [['util', { scope: 'shared' }]] },
    ],
  }],
  'import/no-cycle': 'error',
},
```

With Nx, the equivalent is `@nx/enforce-module-boundaries` with `scope:*` and `type:*` tags, adding `type:platform`.

## Numbered violations

| ID | Violation |
|---|---|
| MM-02.1 | a `feature` imports another `feature` |
| MM-02.2 | a `data-access` imports another scope's `data-access` |
| MM-02.3 | a `ui` imports `data-access`, `feature` or `platform` |
| MM-02.4 | a `util` imports anything but `util` |
| MM-02.5 | `shared` imports a scope |
| MM-02.6 | a `platform` driver imports domain code or the HTTP client |
| MM-02.7 | the mobile app imports code of another app in the repository |
| MM-02.8 | code shared with another app touches React Native, DOM, network, storage or environment |
| MM-02.9 | an import cycle or an `index.ts` barrel |

## Example

Violation of MM-02.3 (a UI component fetching data):

```tsx
// enrollments/ui/lesson-row.tsx
import { useLessons } from '../data-access/enrollments.queries'; // MM-02.3

export function LessonRow({ enrollmentId }: { enrollmentId: number }) {
  const { data } = useLessons(enrollmentId);
  return <Text>{data?.[0].title}</Text>;
}
```

Conformant: the `feature` fetches and hands props down.

```tsx
export function LessonRow({ title, durationLabel, completed, onComplete, pending }: Props) {
  return <View>{/* presents only */}</View>;
}
```

## Checklist

- MM-02.1 to MM-02.9 as numbered above;
- MM-10.4 the rules are in the lint at `error`, with cycles forbidden, each fired against a violating fixture;
- a documented exception carries its reason (`TODO(<axis>): <reason>`).

## Sources

- [eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries)
- [Nx module boundaries](https://nx.dev/docs/features/enforce-module-boundaries)
