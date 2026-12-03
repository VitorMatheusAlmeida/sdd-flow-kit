# Workspace and anatomy

## Principle

The backend lives in its **own repository**. The clients live in **one Nx + pnpm workspace** where `apps/web` and `apps/mobile` are **independent projects**: separate targets, tests, builds and releases. Inside the mobile app, code is organised by **scope × type**, the same taxonomy as `frontend-modules`, plus one extra place for device adapters: `shared/platform`.

The generic Nx knowledge (tags, boundaries, targets, affected, generators, migrate) is owned by `../../frontend-modules/reference/nx-workspace.md`. This file adds only what is specific to mobile.

## Why

Two apps in one repository break together unless the graph forbids it. What isolates them is the dependency graph, separate targets and the absence of imports between platforms, not the port they run on. A change to a neutral package affects both, on purpose. Without a fixed anatomy, "where does this live" gets a different answer in every screen.

## The workspace

```text
workspace/
├── apps/
│   ├── web/                 Next.js (platform:web)
│   └── mobile/              Expo app (platform:mobile)
├── libs/
│   ├── web/<scope>/<type>/        platform:web
│   ├── mobile/<scope>/<type>/     platform:mobile
│   └── neutral/<name>/            platform:agnostic: pure utilities only
├── nx.json
├── pnpm-workspace.yaml
└── package.json
```

- The backend is **not** in this workspace. It publishes the contract package; the clients install it (see [`contract.md`](contract.md)).
- `nx run mobile:start`, `nx run web:dev` and `nx affected -t lint test build` are the entry points. Each app also keeps its own scripts so it can run alone.
- Run the packager and the web server on **different ports**, and do not make either start depend on the other.
- A small app can keep the folders below directly under `apps/mobile/src/` and adopt `libs/` when a second consumer appears. The taxonomy is the same.

## Mobile-specific Nx points

- Use the Expo plugin of Nx for the app's targets; keep the Metro configuration in the app, not shared.
- EAS builds and updates **run from `apps/mobile`**, with the monorepo settings the Expo documentation describes for pnpm workspaces.
- Native folders (`ios/`, `android/`) are **generated** from configuration and config plugins. Edit the app config and plugins, not the generated folders. If a project does commit them, that is a documented exception.
- Tags for mobile libraries: `platform:mobile`, `scope:<resource>`, `type:<feature|ui|data-access|util|platform>`.

## Anatomy of the app

```text
apps/mobile/src/
├── app/                                  route files and shell only
├── courses/
│   ├── feature-catalog/
│   ├── data-access/
│   ├── ui/
│   └── util/
├── enrollments/
│   ├── feature-purchase/
│   ├── feature-pass/
│   ├── feature-check-in/
│   ├── data-access/
│   ├── ui/
│   └── util/
├── conversations/
│   ├── feature-chat/
│   ├── data-access/
│   └── ui/
└── shared/
    ├── data-access/api/                  the single transport to the backend
    ├── platform/{camera,connectivity,notifications,secure-storage,private-files}/
    ├── ui/                               neutral design system
    └── util/
```

| Piece | What it is | May import |
|---|---|---|
| `app/` | route files: read params, render the page of a `feature`; layouts and providers | `feature` |
| `feature-<journey>` | one use case across its screens: interaction state, composition of data | `ui`, `data-access`, `util`, `shared/platform` through an interface; never another `feature` |
| `ui` | presentational component: props in, callbacks out | `ui`, `util` |
| `data-access` | the delegation to the API for one resource: calls, key factory, query and mutation hooks, local persistence of that resource | `data-access` of the same scope and of `shared`, `util` |
| `util` | pure function: formatting, labels, display calculations | `util` |
| `shared/platform` | adapters for camera, connectivity, push, secure storage and private files; know no domain | `util` |

Rules that hold the shape:

- `app` interprets the route and mounts a `feature`. A route file with business logic is a violation.
- A capability of the device is reached through an interface owned by a `feature` or `data-access` and implemented in `shared/platform`; the UI never calls a native module.
- `shared` imports no scope.
- Create a type folder only when it has content. A simple journey may be just `feature-` plus `data-access/`.
- A screen that only composes (a home dashboard) gets an area scope (`dashboard/`) with a `feature-` and no `data-access`.

## Language and naming

Identifiers, folders and files are in **English**, `kebab-case`. Text the user sees is in the **product language**. Route segments seen in deep links follow the product language when they are public URLs.

## Example

The enrollment pass journey (full code in [`worked-example.md`](worked-example.md)):

```text
src/app/(tabs)/matriculas/[id]/passe.tsx          → renders <EnrollmentPassScreen id={id} />
src/enrollments/feature-pass/enrollment-pass-screen.tsx
src/enrollments/feature-pass/use-enrollment-pass.ts
src/enrollments/data-access/enrollments.keys.ts
src/enrollments/ui/enrollment-pass-card.tsx
src/shared/platform/private-files/private-files.ts
```

## Checklist

- MM-01.1 route files only read params and render a feature;
- MM-01.2 every file sits in `<scope>/<type>` or `shared/<type>`;
- MM-01.3 one scope per API resource and `shared` imports no scope;
- MM-01.4 native folders are generated; configuration and plugins are edited instead;
- MM-01.5 identifiers in English `kebab-case`, user text in the product language;
- MM-10.4 every project carries `platform`, `scope` and `type` tags.

## Cross-links

- Boundary rules and tags: [`boundaries.md`](boundaries.md).
- Generic Nx workspace knowledge: `../../frontend-modules/reference/nx-workspace.md`.
- Web anatomy for comparison: `../../frontend-modules/reference/module-anatomy.md`.
- Names and functions inside files: `../../clean-code/`.

## Sources

- [Expo monorepos](https://docs.expo.dev/guides/monorepos)
- [EAS build in monorepos](https://docs.expo.dev/build-reference/build-with-monorepos/)
- [Nx with Expo](https://nx.dev/docs/technologies/react/expo/introduction)
- [pnpm workspaces](https://pnpm.io/workspaces)
