# Project instructions

This project uses **sdd-flow-kit**: spec-driven development with spec-kit, flowcharts and walkthrough scripts, table diagrams, and walkthroughs (manual test batteries with fixes) per flow. Adapt this file to the project; keep it short.

## Where project facts live

- **`sdd.config.json`** (repository root) is the single source of project setup: language, base branch, frontend and backend paths, how to run lint and tests, environments, test accounts, walkthrough decisions. Skills read it; do not hard-code its values anywhere else, and do not guess them — when a key is missing, ask.
- **`specs/<feature>/`** holds each feature: `spec.md`, `plan.md`, `tasks.md`, `fluxos.drawio`, `roteiros/`, `tabelas.planejado.dbml`, and the walkthrough folder.
- **`.specify/memory/constitution.md`** holds the project principles (`/speckit-constitution`).

## How work flows

1. `/speckit-specify` → `/speckit-clarify` (when needed) → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.
2. `/speckit-tables`, `/speckit-flows` and `/speckit-clarify` are conditional tools, not routine steps. The command with enough context suggests only what applies: flows for a user-facing journey/screen/navigation change; tables for persisted schema changes; clarify for material ambiguity. Existing `fluxos.drawio` or `tabelas.planejado.dbml` is updated only when later work changes it. The owner edits those artifacts; the next applicable run judges each edit before absorbing it.
3. `/speckit-analyze` always ends in `/speckit-triage` (mandatory `after_analyze` hook): one menu question per finding, with what is wrong, why it matters and the solution options, recommended first; the chosen ones are applied to the feature artifacts, never committed without permission.
4. Each flow (`R##`) is closed by a walkthrough with the `flow-walkthrough` skill: 18 points, matrix, second round. The PR goes out only when the matrix is complete and the owner asks.

## Quality bar — before calling anything done

- **Names** reveal intent; **functions** do one thing at one level of abstraction → `clean-code`.
- **Errors**: exceptions, not error codes; `null` only from a repository read, turned into an exception right away → `clean-code`.
- **Architecture skills are conditional:** apply only the architecture module skills installed in this repository. `clean-code` is always available. Do not invent or fetch a missing backend, frontend, or mobile skill.
- **Backend, when `backend-modules` is installed:** module ownership, cross-module writes, authorization, persistence, privacy, queries, cache, queues, and compatible schema evolution.
- **Frontend, when `frontend-modules` is installed:** scope-by-type boundaries, generated contracts, server/client data, URL state, browser security, privacy, and releases.
- **Mobile, when `mobile-modules` is installed:** scope-by-type boundaries, device drivers, navigation, offline data, protected storage, privacy, testing, OTA, and store releases.
- **Security:** use `clean-code` trust-boundary rules plus every installed architecture skill that applies to the changed code.
- **Dependencies**: the language and platform first, then the framework, then what is installed, and only then a new package (e.g. native `fetch` before `axios`) — decided at planning → `clean-code`.
- **Schema** changes follow the installed architecture skill; when no architecture skill applies, require an explicit migration and compatibility plan.
- **Refactoring** only with tests covering the behaviour first, in small steps, never mixed with a behaviour change → `clean-code`.
- **Screens** go through the walkthrough points → `flow-walkthrough`. Reviews use `code-analyze`.

## Language

Tooling (skills `speckit-*`, scripts, templates) is in English. Generated documents (specs, plans, tasks, walkthrough scripts, matrices, diagram labels) are in `project.locale`. Code identifiers are in English.

## Rules

- No commit without the owner's explicit permission. Commit messages follow Conventional Commits: `type(scope): subject`.
- Confirm before anything hard to reverse (migrations, deletes, force pushes, publishing).
- A question asks for analysis, not an edit: change code only when asked.
- Test data uses `walkthrough.testDataPrefix`; e-mails go only to `testEmail`; never real people's data in development.
