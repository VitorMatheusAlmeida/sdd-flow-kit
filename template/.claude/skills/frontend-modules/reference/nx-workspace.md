# Nx workspace — several frontends, one graph

## 1. Principle

A single Next application does not need Nx: the scope × type taxonomy works with plain folders and `eslint-plugin-boundaries`. **When a repository holds more than one frontend** (for example a web app and a mobile app), or shared libraries with more than one consumer, **the canonical shape is an Nx workspace over pnpm**: every frontend is an independent **project**, every module is a **library** with **tags**, and the rules of `boundaries.md` become **constraints the linter enforces**.

This file owns the generic Nx knowledge for frontends. Skills for other clients (mobile) point here and add only what is specific to them.

## 2. Why

- The project graph is derived from the **real imports**, so a forbidden dependency is visible and lintable. A graph taken from declared dependencies alone misses imports that skip the declaration.
- `@nx/enforce-module-boundaries` is a stable, documented lint rule that reads tags. The same taxonomy as this skill (`feature`, `ui`, `data-access`, `util`, scope) maps to tags one to one.
- `nx affected` runs only the tasks a change reaches, so two apps in one repository do not rebuild each other for unrelated changes.
- `nx migrate` and generators keep toolchain upgrades and new projects consistent.

**When Nx is not worth it:** one application, one consumer of each module, a small team. Stay with plain folders and `eslint-plugin-boundaries`. **When a lighter orchestrator is enough:** a small, JavaScript-only monorepo whose only pain is cache and parallelism and which does not need enforced architecture. In that case a task runner without a project graph is simpler. Choose Nx when boundaries must be enforced and apps must stay independent.

## 3. Layout

```text
workspace/
├── apps/
│   ├── web/                       Next.js app (tag platform:web)
│   └── mobile/                    other client (tag platform:mobile)
├── libs/
│   ├── web/<scope>/<type>/        e.g. libs/web/courses/data-access
│   ├── mobile/<scope>/<type>/
│   └── neutral/<name>/            platform:agnostic, pure code only
├── nx.json
├── pnpm-workspace.yaml
└── package.json
```

- An **app** is a shell: routes, providers, configuration. Its code lives in libraries (the "code outside `app`" strategy, now as libraries).
- A **library** is `<scope>/<type>` of `module-anatomy.md`: `libs/web/courses/data-access`, `libs/web/enrollments/feature-enrollment`.
- A `neutral` library holds only pure code: no React, DOM, native module, network, storage, cache or environment.
- The backend is **not** in this workspace when it has its own repository. It publishes a contract package that the apps install (`contract.md`).

## 4. Tags

Every project carries **three kinds of tag**, set in `project.json` (or the `nx` block of `package.json`):

| Tag | Values | Meaning |
|---|---|---|
| `platform:` | `web`, `mobile`, `agnostic` | where the code may run |
| `scope:` | one per API resource, plus `shared` | the domain owner |
| `type:` | `feature`, `ui`, `data-access`, `util` (and `platform` for device adapters in a mobile app) | the role |

```jsonc
// libs/web/courses/data-access/project.json
{ "name": "web-courses-data-access", "tags": ["platform:web", "scope:courses", "type:data-access"] }
```

**A project without tags cannot depend on any other project.** An untagged project is therefore a visible error, not a silent hole.

## 5. Boundary constraints

```js
// eslint.config.mjs (flat config)
import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@nx/enforce-module-boundaries': ['error', {
        allow: [],
        depConstraints: [
          // platform
          { sourceTag: 'platform:web',      onlyDependOnLibsWithTags: ['platform:web', 'platform:agnostic'] },
          { sourceTag: 'platform:mobile',   onlyDependOnLibsWithTags: ['platform:mobile', 'platform:agnostic'] },
          { sourceTag: 'platform:agnostic', onlyDependOnLibsWithTags: ['platform:agnostic'] },
          // type
          { sourceTag: 'type:feature',     onlyDependOnLibsWithTags: ['type:ui', 'type:data-access', 'type:util'] },
          { sourceTag: 'type:ui',          onlyDependOnLibsWithTags: ['type:ui', 'type:util'] },
          { sourceTag: 'type:data-access', onlyDependOnLibsWithTags: ['type:data-access', 'type:util'] },
          { sourceTag: 'type:util',        onlyDependOnLibsWithTags: ['type:util'] },
          // scope: shared knows no scope
          { sourceTag: 'scope:shared',     onlyDependOnLibsWithTags: ['scope:shared'] },
          // scope: data-access uses only its own scope and shared (one rule per scope)
          { allSourceTags: ['type:data-access', 'scope:courses'],     onlyDependOnLibsWithTags: ['scope:courses', 'scope:shared'] },
          { allSourceTags: ['type:data-access', 'scope:enrollments'], onlyDependOnLibsWithTags: ['scope:enrollments', 'scope:shared'] },
        ],
      }],
    },
  },
];
```

Notes:

- All constraints that match a source apply together (logical AND). `sourceTag` matches one tag; **`allSourceTags` matches a project that has all the listed tags**, which is how "`data-access` of scope X uses only X and `shared`" is written. Add one such rule per scope, or generate them.
- `feature` importing `feature` is forbidden by the `type:feature` rule: its allowed targets exclude `type:feature`. Code **inside** one `feature` library is not checked, so a journey is one library.
- `feature` and `ui` may use `data-access` and `ui` of **other scopes**: no scope rule is written for them.
- The linter also reports **circular dependencies** between projects. Barrels are not needed: libraries expose their public API through the path alias configured for each project.
- Lint at **`error`**, then **fire each rule against a violation before adopting it** (a file that breaks it must fail).
- Without Nx, the same rules are written with `eslint-plugin-boundaries` as in `boundaries.md`.

## 6. Targets, inference and affected

- Install the **plugins** for the tools in use (Next, the mobile client, ESLint, the test runner). Plugin entries in `nx.json` **infer** targets (`build`, `dev`, `lint`, `test`) from each project's own configuration files, so `project.json` only holds what inference cannot know: tags, and any target override.
- Run an app by its target: `nx run web:dev`, `nx run mobile:start`. Each app also keeps its own package scripts, so it can run alone, on its own port.
- **CI runs `nx affected -t lint test build`.** It selects the tasks whose inputs the change reaches. Give CI the **full Git history** (no shallow clone) and set `base` and `head` explicitly, or the affected set is wrong.
- Declare **inputs and outputs** of targets (named inputs such as `production` that exclude test files): Nx selects tasks from them, and `dependsOn` alone does not mark a task as affected.
- **Lockfile changes:** set `pluginsConfig["@nx/js"].projectsAffectedByDependencyUpdates` to `"auto"` so that a dependency bump affects only the projects that resolve the changed package. The default, `"all"`, affects every project.
- A change to a neutral library affects every consumer, on purpose. A change inside `apps/web` never affects `apps/mobile`.

## 7. Generators and upgrades

- Create a library with a **generator** and pass the tags at creation, so no project is born untagged. Prefer the plugin's generator for the type (a React library, a Next app) over copying a folder.
- **Upgrade with `nx migrate`**, one major version at a time: it first updates `package.json` and writes `migrations.json`; after installing, `nx migrate --run-migrations` applies the migrations to configuration and source. Review the diff between the two steps. Choose `required` first, then catch up on optional dependencies in a separate change.

## 8. What not to do

- Do not import across platforms to "save a file": share only the contract package and pure neutral code.
- Do not leave a project untagged or add a catch-all constraint (`*` to `*`) to silence the rule.
- Do not use `allow: [...]` to bypass a violation; fix the dependency.
- Do not let one app's script call the other app's build.
- Do not run `nx affected` on a shallow clone.
- Do not create a library per file. A library is a module (`<scope>/<type>`), not a component.

## 9. Example

A violation and its message: `libs/web/courses/ui` importing `libs/web/courses/data-access`:

```text
A project tagged with "type:ui" can only depend on libs tagged with "type:ui" or "type:util".
```

Checking a new workspace against this file: every project has the three tag kinds; the constraints above are present at `error`; one violation per constraint fails the lint; `nx affected` runs on a full clone.

## 10. Checklist

- [ ] More than one frontend or more than one consumer of a module, otherwise plain folders are enough?
- [ ] Every project has `platform:`, `scope:` and `type:` tags?
- [ ] The constraints cover platform, type and scope, with `allSourceTags` for per-scope data-access?
- [ ] `@nx/enforce-module-boundaries` is at `error` and each constraint was fired against a violation?
- [ ] Apps do not import each other and CI runs `nx affected` on full history?
- [ ] `projectsAffectedByDependencyUpdates` is `auto`?
- [ ] Libraries are created by generators with tags; upgrades go through `nx migrate`?

## 11. Cross-links

- Import rules in plain words: `boundaries.md`.
- Folders and scopes: `module-anatomy.md`.
- Shared contract package: `contract.md`.

## Sources (consulted 2026-12-03)

- [Nx: enforce module boundaries](https://nx.dev/docs/features/enforce-module-boundaries)
- [Nx: enforce-module-boundaries rule options](https://nx.dev/docs/kb/enforce-module-boundaries)
- [Nx: run only tasks affected by a PR](https://nx.dev/ci/features/affected)
- [Nx: `nx.json` reference (`projectsAffectedByDependencyUpdates`)](https://nx.dev/docs/reference/nx-json)
- [Nx: automate updating dependencies (`nx migrate`)](https://nx.dev/docs/features/automate-updating-dependencies)
- [Nx project graph](https://nx.dev/docs/features/explore-graph)
- [pnpm workspaces](https://pnpm.io/workspaces)
