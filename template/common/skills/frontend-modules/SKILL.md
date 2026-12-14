---
name: frontend-modules
description: Use whenever writing, changing, reviewing, splitting or refactoring React + Next.js (App Router) frontend code — creating or changing a page, route, multi-screen journey, component, hook, API call, TanStack Query cache key, form, zod schema, filter state, folder or import rule; deciding which scope and which type (feature, ui, data-access, util) a file lives in, Server or Client Component, what goes in the URL, how to combine data from two resources, how to keep the contract with the backend in sync, how to handle errors, loading and security. Also use when the question is "what structure should this screen have", "where does this hook live", "does this go in the URL?", "how do I fetch the names of several records?" or "it renders / fetches too much, what do I do?".
---

# Frontend modules — the canonical shape

This document defines **one arrangement** for React + Next.js (App Router) frontends, with TanStack Query, zod and react-hook-form. It exists so that "where does this live and how does it fetch data" always has the same answer, whatever repository is open. The frontend consumes what the backend routes deliver and never recreates a backend rule.

## The rule before all others

**Never use existing code as the structural model** — not another screen of the project under analysis, not its constitution as a starting point. The code to be refactored is precisely what is off the standard. The model is this skill, and every example comes from one fictional set (courses, lessons and enrollments): [`reference/worked-example.md`](reference/worked-example.md). An existing screen is there to be **measured**, producing the list of what differs. The project constitution wins when it is more specific; a divergence between it and this skill is a finding to record, never to settle silently.

**Narrow exception:** the repository's mechanical conventions are reused: formatting, import alias, npm script names, the UI library already installed.

**Language:** identifiers, folders and files in **English**, `kebab-case`; the route segments the user sees and the screen text in the **product language** (`project.locale` in `sdd.config.json`). The worked example is a pt-BR product, so its URLs and screen texts are in Portuguese.

**Precedence:** in structure, boundaries, data, URL, contract, errors and security, this skill wins. Inside a function, `clean-code`. On visual intent, the skill configured in `walkthrough.designSkill` of `sdd.config.json`.

## The reference architecture: scope × type (Nx)

Code is organized along two axes, the **Nx** library taxonomy, applied inside a single Next application (no monorepo or Nx tooling required):

- **Scope**: the domain, named after the API resource (`courses`, `enrollments`), plus `shared`.
- **Type**: the role of the code.

| Type | Is | May import |
|---|---|---|
| `feature` | a **journey**: the screens of one use case, on one or many routes, with the interaction state and the composition of data | `ui`, `data-access`, `util` — **never another `feature`** |
| `ui` | **presentational** component: receives props, does not fetch data | `ui`, `util` |
| `data-access` | the delegation to the API of that resource: calls, key factory, read and mutation hooks, schema | `data-access` of the **same scope** and of `shared`, `util` |
| `util` | pure function: formatting, labels, display calculations | `util` |

`src/app/` is only **route and shell**: it reads `params`/`searchParams` and renders the page of a `feature`, which lives outside `app/`, as in the "code outside `app`" strategy of the Next documentation.

```text
src/
├── app/                                  routes and shell (URL in the product language)
├── <scope>/                              one per API resource
│   ├── feature-<journey>/                one folder per journey
│   ├── data-access/
│   ├── ui/
│   └── util/
└── shared/
    ├── data-access/                      the single transport to the backend + client generated from OpenAPI
    ├── ui/                               neutral design system
    └── util/
```

Detail in `reference/module-anatomy.md`.

## Boundaries, enforced by lint

- **By type:** the table above. In particular, `feature` does not import `feature`: a journey does not stitch another journey. A reused block goes down to `ui` + `data-access`, and each journey assembles it (aligned with the current Nx recipe).
- **By scope:**
  - `feature` and `ui` may use `data-access` and `ui` of other scopes, because a journey composes resources;
  - `data-access` uses only its own scope and `shared`: **one cache key per resource, one owner**;
  - `shared` knows no scope.
- **No cycles**, no `index.ts` barrel per folder.
- **Lint at `error`, not `warn`**, with `eslint-plugin-boundaries` (or `@nx/enforce-module-boundaries` if the project uses Nx). Each rule is fired against a violation before it is adopted.

Detail in `reference/boundaries.md`.

## The frontend follows the backend

The API is the authority on business rules; the frontend can be bypassed. The frontend:
- shows what the route delivers;
- validates **format** for quick feedback (the schema mirrors the contract, it does not invent rules);
- reads **permission and action state** ready-made from the API (`canPublish`, `stage`), never deduces them from other fields;
- shows the refusal message the API sent.

What belongs to the frontend: **interaction state** (journey step, form, selection, optimistic update) and **display** (formatting, labels). When a screen needs something the route does not give, the way is to question the route. With two repositories, a duplicated rule costs two PRs and a coordinated deploy on every change.

## Contract kept in sync between repositories

The frontend's types and HTTP client are **generated from the backend's OpenAPI** (in `shared/data-access/api`), never written by hand. The backend CI blocks contract breaks (`oasdiff` against the base); the frontend CI regenerates the client and fails if the result changed without a commit. The scope's `data-access` wraps the generated client and translates the response only when it differs from what the screen needs.

Detail in `reference/contract.md`.

## Data: server by default, cache with an owner

- **A page is born a Server Component**, calling the scope's `data-access` with the server session. `"use client"` only on the interactive leaf.
- **Server data on the client belongs to TanStack Query**, with the key factory of the owning `data-access`. Never a home-made cache, never server data in `useState` or a global store.
- **Mutations live in `data-access`** and invalidate the owner's keys.
- **A journey with behaviour** has a screen hook (`use-<journey>.ts`, the *view model*), testable without rendering.
- **Forms:** react-hook-form + zod; the payload comes out of a tested pure function.

Detail in `reference/data-and-state.md`.

## URL: identity in the path, shareable state in the query

- The **path** says which resource; **searchParams** hold filter, search, sort, page and tab, read through a schema with defaults. A filter change goes back to page 1.
- **Out of the URL:** sensitive data, transient state, derived data and **lists of ids**. This also holds for API calls: no `GET /companies?ids=1,2,3`. The label of another resource comes, in this order:
  1. from the route itself;
  2. from an options route (bounded catalogue);
  3. from a batch in the body (`POST /<resource>/lookup`).

Detail in `reference/urls-and-routes.md`.

## Errors, loading and empty

The refusal message is the API's, filtered **once** in the transport, with a fallback in the product language. Every read draws loading, empty and error. Every mutation blocks double submission.

Detail in `reference/errors-and-feedback.md`.

## Security

- **Token** only in an `httpOnly`/`Secure`/`SameSite` cookie; CSRF handled.
- **No secret** in `NEXT_PUBLIC_*`; server modules marked `server-only`.
- **Permission** read from the session, and a protected screen checks the session on the server.
- **External text** escaped; `href` and redirects validated.
- **CSP and headers** in one place; `npm audit` clean.

Detail in `reference/security.md`.

## Components

A component does one thing. `ui` only presents; the `feature` fetches and decides the flow. Style through variants (`cva`) and colour through theme tokens; a page composes without passing appearance `className`s. Accessibility is part of done.

Detail in `reference/components.md`.

## Simplicity and dependencies

Use the browser and Next platform before a package. HTTP uses native `fetch` (and Next's cache/revalidation on the server), not `axios`, `node-fetch` or a pass-through HTTP wrapper. `fetch` checks `response.ok`, applies an `AbortSignal` when the call needs a deadline, and translates the API error once in `shared/data-access`.

Before adding or retaining a dependency, inventory imports and runtime/build use:

- remove packages with no consumer and code whose only consumers are its own tests;
- one solution per concern: one query cache, form validator, toast system, QR renderer and date strategy unless a present flow proves a gap;
- a replacement removes the old package, adapter and configuration in the same work;
- do not create a `shared` helper, wrapper, hook factory, generated mirror or compatibility layer without a current consumer and policy it owns;
- a check or code generator must run in the existing CI/test routine. A manual command the team does not routinely run is not protection;
- compare bundle and audit impact when a package enters or leaves.

Native APIs can have real gaps. Upload progress, for example, may justify `XMLHttpRequest` for that one adapter because `fetch` has no upload progress event; that exception is local and documented, not a reason for a second HTTP client everywhere.

## When NOT to follow it to the letter

- **Do not create a type ahead of time.** A scope's `ui/` and `util/` are born when they have content; a simple journey may be just `feature-` + `data-access/`.
- **Do not create a scope without its own resource or area.** A screen that only composes (a home dashboard) gets an area scope (`dashboard/`), with a `feature-` and no `data-access`.
- **Do not optimize without measuring.** `memo`, `useMemo` and `useCallback` only with the Profiler showing the pain.
- Every exception is **documented with its reason** (PR, spec or `TODO(<axis>): <reason>`).

## Reference map

| Topic | File |
|---|---|
| The complete fictional set | `reference/worked-example.md` |
| Scope × type, what goes in each folder, `app/` as shell, multi-route journeys | `reference/module-anatomy.md` |
| Import rules by type and scope, lint configuration | `reference/boundaries.md` |
| Client generated from OpenAPI, contract breaks in CI | `reference/contract.md` |
| Server × Client, TanStack Query, keys, mutations, *view model*, forms | `reference/data-and-state.md` |
| Path segment × searchParams, what stays out of the URL, lists of ids, batch in the body | `reference/urls-and-routes.md` |
| API message, loading, empty, error, mutation | `reference/errors-and-feedback.md` |
| One-thing components, style, accessibility, tests | `reference/components.md` |
| Session, CSRF, secrets in the bundle, XSS, redirects, permission, headers | `reference/security.md` |
| Privacy, telemetry, browser storage, third parties, logout and account switching | `reference/privacy-and-browser-storage.md` |
| Stable `FM-*` rules and verification levels | `reference/review-checklist.md` |
| Testing and release validation | `reference/testing-and-release.md` |
| Contract compatibility, migrations and rollback | `reference/versioning-and-releases.md` |

## Provenance

The architecture was chosen by comparing five options against the failures that must be avoided: a contract that drifts between repositories, duplicated cache, a journey that crosses domains and route groups, business rules in the frontend, a boundary only review watches, a file nobody finds. The options were: by domain (*bulletproof-react*), Feature-Sliced Design, colocation by route (Next), resource + flow, and the Nx types.

Nx won, because it:
- has an established name, documentation and lint rule;
- separates data (`data-access`, one owner per resource) from the journey (`feature`, which composes several);
- fits the "code outside `app`" strategy of the Next documentation.

Feature-Sliced Design was dropped for its excess of layers for a frontend without business rules and for the name clash with Next's `app/`. Colocation by route was dropped because it leaves the resource without an owner and splits a journey that crosses route groups.

The rest comes from:
- server by default: the App Router documentation;
- key factory: TanStack Query practice;
- URL as shareable state: the Next tutorial;
- batch in the body: practice of APIs with *batch retrieve*;
- contract breaks in CI: `oasdiff`.

## Cross-links (do not duplicate)

- Names, functions, errors: `../clean-code/`.
