# Module anatomy

## Principle

Code lives in `src/<scope>/<type>/`: one **scope** per API resource (plus `shared`, and area scopes for screens that only compose), and one **type** per role. `src/app` holds route files and the shell. Device capabilities live in `src/shared/platform/<capability>/`, as domain-free drivers.

## Why

Without a fixed anatomy, "where does this live" gets a different answer in every screen, and a file that mixes fetching, layout and native calls cannot be reused or tested. Grouping by resource keeps a change to one resource in one folder; grouping by type inside it keeps the dependency direction visible.

## The tree

```text
src/
├── app/                                  route files and shell only (Expo Router)
├── courses/
│   ├── feature-catalog/
│   ├── data-access/
│   ├── ui/
│   └── util/
├── enrollments/
│   ├── feature-enrollment/
│   ├── feature-learning/
│   ├── data-access/
│   └── ui/
├── account/
│   └── feature-sign-out/                 area scope: composes several resources
└── shared/
    ├── data-access/api/                  the single HTTP client, error filter and session
    ├── platform/                         one folder per device capability the app uses
    ├── ui/                               neutral design system
    └── util/
```

| Piece | What it is | May import |
|---|---|---|
| `app/` | route files: read params, render the page of a `feature`; layouts and providers | `feature`, `ui`, `util` |
| `feature-<journey>` | one use case across its screens: interaction state, composition of data | `ui`, `data-access`, `util`, `platform`; never another `feature` |
| `ui` | presentational component | `ui`, `util` |
| `data-access` | calls, key factory, query and mutation hooks, local persistence of one resource | `data-access` of the same scope and of `shared`, `util`, `platform` |
| `util` | pure function: formatting, labels, display calculations | `util` |
| `shared/platform/<capability>` | a domain-free driver: interface and implementations | `util` |

Rules that hold the shape:

- `app` interprets the route and mounts a `feature`. A route file with business logic is a violation.
- `shared` imports no scope.
- Create a type folder only when it has content. A simple journey may be just `feature-` plus `data-access/`.
- A screen that only composes (a home dashboard, the logout) gets an area scope with a `feature-` and no `data-access`.
- Native folders (`ios/`, `android/`) are **generated** from the app config and config plugins (continuous native generation). Edit the config and plugins, not the generated folders; committing them is a documented exception.

## The `platform` layer

`shared/platform` is to the **device** what `shared/data-access/api` is to the **network**. Each folder is one capability the app actually uses (`camera/`, `notifications/`, `secure-storage/`, `local-database/`, `connectivity/`, `biometrics/`...) and holds:

1. **the interface**, written in device terms (`read(key)`, `requestPermission()`, `removeNamespace(name)`), never in domain terms;
2. **the implementation** that calls the native module, split by OS when the platforms differ (`code-scanner.ios.ts`, `code-scanner.android.ts`).

| Who | Uses `platform` for | Example |
|---|---|---|
| `feature` | device interaction inside a journey | the scan journey asks the camera permission and reads a code |
| `data-access` | a device resource that belongs to a resource's data | the session reads the refresh token from secure storage; offline lessons are written to the local database |
| `ui`, `util` | never | a card receives what to show; a formatter is pure |
| `platform` | only `util` | the driver knows no course, no enrollment, no HTTP client |

**The business meaning stays out of the driver.** "Register this device for the user's notifications" is an API call plus a device token: the token comes from `platform/notifications`, the call lives in a `data-access`.

**The interface lives with the driver, not with each consumer.** A driver is infrastructure shared by every scope, like the HTTP client. If each consumer declared its own interface, the driver in `shared` would import the consumer, and `shared` would know a scope. The driver publishes one generic interface; consumers depend on it; tests replace it with a fake of the same interface.

## Language and naming

Identifiers, folders and files in **English**, `kebab-case`. Text the user sees in the **product language**. Route segments seen in links follow the product language when they are public URLs.

## Monorepo with a web app

When the repository also holds a web app, the mobile app is an **independent project**: its own targets, tests, build and release. The two apps never import each other. Only **types generated from the API contract** and **pure utilities** (no React, DOM, React Native, network, storage or environment) are shared, from a neutral package. A change inside the mobile app never requires the web build, and the reverse.

## Example

The lessons journey (full code in [`worked-example.md`](worked-example.md)):

```text
src/app/(tabs)/matriculas/[enrollmentId]/aulas.tsx   → renders <LessonsScreen params={...} />
src/enrollments/feature-learning/lessons-screen.tsx
src/enrollments/feature-learning/use-lessons-screen.ts
src/enrollments/data-access/enrollments.keys.ts
src/enrollments/ui/lesson-row.tsx
src/shared/platform/connectivity/connectivity.ts
```

## Checklist

- MM-01.1 route files only read params and render a feature;
- MM-01.2 every file sits in `<scope>/<type>` or `shared/<type>`;
- MM-01.3 one scope per API resource and `shared` imports no scope;
- MM-01.4 native folders are generated; configuration and plugins are edited instead;
- MM-01.5 identifiers in English `kebab-case`, user text in the product language;
- MM-01.6 each `platform` folder is one capability, with an interface in device terms and no domain import.

## Sources

- [Expo Router](https://docs.expo.dev/router/introduction/)
- [Expo continuous native generation](https://docs.expo.dev/workflow/continuous-native-generation/)
- [Nx module boundaries (library types)](https://nx.dev/docs/features/enforce-module-boundaries)
