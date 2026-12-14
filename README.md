# sdd-flow-kit

**Language / Idioma:** [English](#english) · [Português (pt-BR)](#português-pt-br)

This README is the only instruction document of the kit, in two languages with the same content. Use the index of your language to jump to what you need. It is not installed into projects.

Este README é o único documento de instruções do kit, em dois idiomas com o mesmo conteúdo. Use o índice do seu idioma para ir direto ao que precisa. Ele não é instalado nos projetos.

---

# English

## Contents

1. [What the kit is](#what-the-kit-is)
2. [What the kit includes](#what-the-kit-includes)
3. [Integrations and installer contract](#integrations-and-installer-contract)
4. [How the workflow fits together](#how-the-workflow-fits-together)
5. [Requirements](#requirements)
6. [Install](#install)
   - [Full kit](#full-kit)
   - [Architecture selection](#architecture-selection)
   - [Project modules](#project-modules)
   - [Already using Spec Kit](#already-using-spec-kit)
   - [Skills only (no Node, no Python)](#skills-only-no-node-no-python)
7. [Configure](#configure)
   - [`sdd.config.json`](#1-sddconfigjson)
   - [Constitution](#2-constitution)
   - [Table diagrams (Prisma)](#3-table-diagrams-prisma)
   - [Git quality modules](#4-git-quality-modules-optional)
   - [Architecture Decision Records](#5-architecture-decision-records-optional-adr-module)
   - [Architecture rules in ESLint](#6-architecture-rules-in-eslint-optional-boundaries-module-nestjs--prisma)
   - [The rest](#7-the-rest)
8. [Use: commands at a glance](#use-commands-at-a-glance)
9. [Skills by block](#skills-by-block)
   - [Overview of the blocks](#overview-of-the-blocks)
   - [Foundation block: `clean-code`, `code-analyze`](#foundation-block--quality-in-any-code)
   - [Specification workflow block (Spec Kit)](#specification-workflow-block--spec-kit)
   - [Backend block](#backend-block)
   - [Frontend block](#frontend-block)
   - [Mobile block](#mobile-block)
   - [Visual design block](#visual-design-block)
   - [Flow walkthrough block](#flow-walkthrough-block)
10. [UI and UX workflow](#ui-and-ux-workflow)
    - [What good UI and UX mean here](#what-good-ui-and-ux-mean-here)
    - [End-to-end workflow (11 steps)](#end-to-end-workflow)
    - [Web checklist](#web-checklist)
    - [Mobile checklist](#mobile-checklist)
    - [Staff and high-pressure operations](#staff-and-high-pressure-operations)
    - [Accessibility baseline](#accessibility-baseline)
    - [Offline and permissions](#offline-and-permissions)
    - [Common failures](#common-failures)
    - [Definition of done](#definition-of-done)
11. [Recipes by situation](#recipes-by-situation)
12. [Precedence between skills](#precedence-between-skills)
13. [Working agreements the kit assumes](#working-agreements-the-kit-assumes)
14. [Language status](#language-status)
15. [Upgrading](#upgrading)
16. [Developing the kit](#developing-the-kit)
17. [License and third-party notices](#license-and-third-party-notices)

## What the kit is

An agent-neutral **spec-driven development** setup with full project integrations for Claude, Kiro, Codex/Agents, Cursor, Copilot, and Gemini. Portable skills have one canonical English source under `template/common/skills`; integration-specific paths and instructions live under `template/integrations`.

A **skill** is a folder with a `SKILL.md` (the summary the agent reads first) and, next to it, `reference/` (detail read only when the subject asks for it), `scripts/` (tools that run without dependencies) and sometimes `library/` or `templates/`. An agent loads a skill by the **description** in its `SKILL.md`, or because a workflow command tells it to.

Everything works **offline**: no skill downloads rules, fonts or data. No skill hard-codes a path, an account or a rule of your project: project facts live in `sdd.config.json`, in the code, in the seed and in the env files.

## What the kit includes

- **[GitHub Spec Kit](https://github.com/github/spec-kit)**, already installed: `/speckit-specify → /speckit-plan → /speckit-tasks → /speckit-implement`.
- **Flowcharts and walkthrough scripts** per feature (`speckit-flows`): a detailed `fluxos.drawio` you can edit in draw.io (the whole process map on the first page, then one page per journey), and one test script per user journey. Your edits to the drawing are read, judged and turned into impact on scripts, spec and tasks; rules that change in the spec after the drawing (a clarification, a review) are laid over the drawing and the scripts, from the base the drawing records.
- **Table diagrams** per feature (`speckit-tables`): one `tabelas.planejado.dbml` to paste into [dbdiagram.io](https://dbdiagram.io), with only the tables of the spec as they will be (new and changed), the tables they reference and the enums they use, so it opens on its own. A checker lists what changes against the current schema; your edits made in dbdiagram are judged before they are kept.
- **Findings menu** after every analysis (`speckit-triage`): `/speckit-analyze` ends in a selectable menu, one question per finding, explaining what is wrong and why it matters, with the solution options (recommended first); the chosen ones are applied to the feature artifacts.
- **Flow walkthroughs** (`flow-walkthrough`): a manual test battery with fixes for each journey — 18 points per screen and route, a matrix generated from the code, scans of code, API, security, accounts and screens, captures at every viewport, and a second round before the PR.
- **Visual design** (`visual-design`): a committed visual direction per product, recorded in `DESIGN.md`, with an offline library of archetypes, local fonts, page anatomy and composition patterns, so generated screens stop converging on the same palette, type and layout.
- **Code-quality skills**: `clean-code`, `backend-modules` (NestJS + Prisma), `frontend-modules` (React + Next.js App Router), `mobile-modules` (React Native + Expo) — the three architecture skills never depend on one another; each uses `clean-code` as its only skill baseline — and `code-analyze` (reviews bugs and flow problems against `clean-code` plus only the architecture skills installed in the repository).
- **Selectable project hygiene**: independent modules for ADRs, Prettier-on-staged-files, Conventional Commit messages, a repository-owned pre-push gate, GitHub issue/PR templates, architecture boundaries, and PR diff hygiene.

Every project fact has one owner: what the code, the seed or an env file already states is read from there, and `sdd.config.json` holds only what no other file owns.

## Integrations and installer contract

| Integration | Full kit | Portable skills | Project skills path |
|---|---:|---:|---|
| Claude | yes | yes | `.claude/skills` |
| Kiro | yes | yes | `.kiro/skills` |
| Codex / Agents | yes | yes | `.agents/skills` |
| Cursor | yes | yes | `.cursor/skills` |
| Copilot | yes | yes | `.github/skills` |
| Gemini | yes | yes | `.gemini/skills` |

- Full installation accepts one or more integrations (`--agent claude,kiro` / `-Agent claude,kiro`), installs each selected skill set and instruction overlay, and records the complete list in `.specify/integration.json` and `.specify/init-options.json`. The first selected integration remains the compatibility default for tools that understand only one `ai` value.
- `--list-integrations` / `-ListIntegrations` inspects capabilities.
- Result classes: `0` success, `2` invalid input or unsupported capability, `3` managed-content conflict, `4` check drift, `5` application failure.
- Existing files are preserved unless `--force` / `-Force` is explicit.
- Node.js is not required by either native installer. During an interactive full installation, the installer offers to install the latest Node.js LTS when version 22 or newer is unavailable. Automated runs use `--install-node` / `-InstallNode` or opt out with `--skip-node` / `-SkipNode`.

## How the workflow fits together

`/speckit-flows`, `/speckit-tables` and `/speckit-clarify` are conditional tools, not routine ceremony. The command that has enough context suggests one only when it applies: flows for a user-facing journey/screen/navigation change; tables for persisted schema changes; clarify for material ambiguity. An existing `fluxos.drawio` or `tabelas.planejado.dbml` is updated when later work changes it. `/speckit-triage` is the exception: it runs automatically after every `/speckit-analyze`. The design skill is loaded by plan, tasks and implement only when the spec has a **Design Scope** section.

```text
/speckit-constitution ─► principles + Visual Identity (once; amendments later)
/speckit-specify ─► spec.md (flows, preserved behaviour for refactors, Design Scope when screens change)
/speckit-plan ────► plan.md, data-model, contracts
                    └─ if schema changes ─► /speckit-tables ─► tabelas.planejado.dbml (dbdiagram)
                    └─ if journey changes► /speckit-flows ──► fluxos.drawio + roteiros/R##-*.md
                    └─ if Design Scope ──► design skill ────► page decision per screen
/speckit-tasks ───► tasks.md
                    └─ if flow exists/needed ─► /speckit-flows ─► UX gates + one walkthrough task per script
                    └─ if Design Scope ──► design tasks before each screen + design review
/speckit-analyze ─► findings report
                    └─ automatic ───► /speckit-triage ─► one question per finding, chosen fixes applied
/speckit-implement► code (screens only from DESIGN.md tokens when Design Scope exists)
                    └─ if planned table file exists and schema changed ─► /speckit-tables
/speckit-converge ◄─ if artifacts exist ─── absorb your edits to fluxos.drawio/tabelas.planejado.dbml
walkthrough R## ──► flow-walkthrough: matrix-R##.md, scans, captures, fixes, second round ─► PR on request
```

## Requirements

| Tool | Why | Required |
|---|---|---|
| [Claude Code](https://claude.com/claude-code) or another supported agent | runs the skills and the spec-kit commands | yes |
| Node.js **22+** | walkthrough, flow, table, design, manifest, formatting, and test scripts; the installer can offer the latest LTS | for those features |
| git | history is the base for "what changed" in drawings and diagrams | yes |
| PowerShell (Windows PowerShell 5.1, or [PowerShell 7](https://learn.microsoft.com/powershell/scripting/install/installing-powershell) `pwsh` on macOS/Linux) | the bundled spec-kit scripts are the PowerShell variant | yes |
| Chrome or Edge | screen scans and captures (headless, no extension). Other path: set `SDD_BROWSER` | for walkthroughs and design scans |
| [draw.io](https://www.drawio.com) (desktop, VS Code extension or app.diagrams.net) | to view and edit `fluxos.drawio` | to edit flows |
| Prisma + [`prisma-dbml-generator`](https://www.npmjs.com/package/prisma-dbml-generator) | produces `dbml/schema.dbml`, the source of the table diagrams | for tables |
| [Specify CLI](https://github.com/github/spec-kit) | only to upgrade spec-kit or switch to the bash variant | optional |

The architecture skills assume a **NestJS + Prisma** backend, a React/Next.js frontend and a React Native/Expo app; the walkthrough discovers screens and routes for `next-app-router` and `nestjs`, and works with any stack in `manual` mode.

## Install

### Full kit

```bash
git clone https://github.com/VitorMatheusAlmeida/sdd-flow-kit.git
./sdd-flow-kit/install.sh --template --project path/to/your-project --agent claude,kiro --module-skills mobile --project-modules ci,husky,github-templates,adr --dry-run
./sdd-flow-kit/install.sh --template --project path/to/your-project --agent claude,kiro --module-skills mobile --project-modules ci,husky,github-templates,adr --install-node
```

```powershell
.\sdd-flow-kit\install.ps1 -Template -Project path\to\your-project -Agent claude,kiro -ModuleSkills mobile -ProjectModules ci,husky,github-templates,adr -DryRun
.\sdd-flow-kit\install.ps1 -Template -Project path\to\your-project -Agent claude,kiro -ModuleSkills mobile -ProjectModules ci,husky,github-templates,adr -InstallNode
```

Run without flags, the installer asks whether you want the whole kit or only skills. Interactive full installation first selects architecture skills and then presents every optional project item separately. Automation uses `--module-skills` / `-ModuleSkills` for `backend`, `frontend`, and `mobile`, and `--project-modules` / `-ProjectModules` for project files. Omitting either option preserves its former automated defaults; pass `none` for no architecture skill or for core-only project files. `clean-code` and the Spec Kit workflow skills remain installed regardless of architecture selection.

Interactive selectors use Up/Down or J/K to move. Enter or Space selects/deselects the item under the cursor; selection does not close the screen. Move to **Continue and confirm** and press Enter to proceed. `A` toggles all items, and `Q` or Escape cancels. The details panel wraps to the active terminal width. Each architecture item shows its Purpose, Best for, Included files, and Requirements from `template/module-skills.md` while the cursor is over it.

### Architecture selection

| Selection | Installs | Intended repository |
|---|---|---|
| `backend` | `backend-modules` | NestJS + Prisma API/server |
| `frontend` | `frontend-modules` + `visual-design` | React + Next.js App Router web app |
| `mobile` | `mobile-modules` + `visual-design` | React Native + Expo mobile app |
| `none` | no architecture skill; `clean-code` remains | repositories that need only the neutral baseline and workflow skills |

`visual-design` comes with `frontend` or `mobile` and never with `backend` alone; `walkthrough.designSkill` in `sdd.config.json` defaults to it. It works fully offline: fonts, palettes, archetypes, patterns and rules ship inside the skill, and no script reaches the network.

### Project modules

Project-module aliases `husky` and `github-templates` select their complete groups.

| Module | Adds | Needs after installation |
|---|---|---|
| `ci` | Stack-neutral pull-request workflow baseline | GitHub Actions; configure the repository's real typecheck, lint, unit, E2E, and build commands |
| `commit-message` | Commit-message hook and Commitlint config | Node.js, Husky, `@commitlint/cli`, and `@commitlint/config-conventional` |
| `pre-commit` | Staged formatting hook, lint-staged, and Prettier configs | Node.js, Husky, lint-staged, and Prettier; add stack-specific lint/tests deliberately |
| `pre-push` | Hook that calls the repository-owned `prepush` npm script | Node.js, Husky, and a required `scripts.prepush` implementation |
| `github-issues` | GitHub issue forms | A GitHub repository; no runtime dependency |
| `github-pr` | GitHub pull-request template | A GitHub repository; no runtime dependency |
| `adr` | ADR index and decision template | Markdown and a team review process |
| `boundaries` | NestJS + Prisma ESLint boundary example | ESLint and `eslint-plugin-import`; adapt paths to the repository |

### Already using Spec Kit

Copy only the kit's additions and keep your installation:

```bash
./sdd-flow-kit/install.sh --template --project your-project --only .claude/skills/speckit-flows,.claude/skills/speckit-tables,.claude/skills/speckit-triage,.claude/skills/flow-walkthrough,.claude/skills/clean-code,.claude/skills/backend-modules,.claude/skills/frontend-modules,.claude/skills/mobile-modules,.claude/skills/visual-design,.claude/skills/code-analyze,.specify/scripts/node,.specify/templates/overrides,.specify/templates/roteiro-template.md,.specify/sdd.config.schema.json,sdd.config.json
```

Then add the hooks of `template/.specify/extensions.yml` to your `.specify/extensions.yml`.

### Skills only (no Node, no Python)

Download or clone this repository and run the installer for your system. In **only skills** mode it asks where to install, which agents should receive the same selection, and which architecture skills (`backend`, `frontend`, `mobile`) apply. `clean-code`, `code-analyze`, and `flow-walkthrough` are always included. It needs only PowerShell on Windows or Bash on macOS/Linux.

```powershell
# Windows (PowerShell 5.1 or 7)
.\install.ps1
# if scripts are blocked: powershell -ExecutionPolicy Bypass -File .\install.ps1
```

```bash
# macOS and Linux
./install.sh
```

The skills are plain folders (`SKILL.md` plus references), so they install into any agent that reads the Agent Skills format:

| Agent | Project folder | User folder (user account) |
|---|---|---|
| `claude` | `.claude/skills` | `~/.claude/skills` |
| `kiro` | `.kiro/skills` | `$KIRO_HOME/skills`, default `~/.kiro/skills` |
| `codex` | `.agents/skills` | `~/.agents/skills` |
| `cursor` | `.cursor/skills` | `~/.cursor/skills` |
| `copilot` | `.github/skills` | `~/.copilot/skills` |
| `gemini` | `.gemini/skills` | `~/.gemini/skills` |
| `agents` | `.agents/skills` (the shared folder; same target as `codex`) | `~/.agents/skills` |

To skip the questions, use `--module-skills` / `-ModuleSkills`. The lower-level `--skills` / `-Skills` option remains available only for an explicit custom package list:

```bash
./install.sh --project ~/code/my-app --agent cursor,gemini --module-skills mobile
./install.sh --project ~/code/my-app --agent cursor,gemini --module-skills mobile --check
./install.sh --user --agent codex --module-skills none --dry-run
```

```powershell
.\install.ps1 -Project C:\code\my-app -Agent cursor,gemini -ModuleSkills mobile
.\install.ps1 -Project C:\code\my-app -Agent cursor,gemini -ModuleSkills mobile -Check
```

- `both` means `claude` plus `kiro`; `all` means every agent above. Agents that share a folder are installed once.
- Each skill is installed as a unit, and an update replaces the whole skill and removes files that no longer exist in the kit.
- With several agents, all targets are written or none (rollback on failure).
- A skill you edited locally, or one installed without a manifest, is a **conflict** and is not overwritten; `--force` / `-Force` replaces it.
- `--check` / `-Check` only reads: it compares the exact file set and hashes with the kit, rejects stale files and a missing manifest.
- The manifest `<skills>/.sdd-flow-kit-manifest.json` records the kit commit and the hash of every file. Both installers write and read the same format.
- Without `--skills`, only-skills mode installs `clean-code`, `code-analyze`, `flow-walkthrough`, and the architecture skills selected by `--module-skills`. Spec Kit command skills depend on `.specify/` and belong to full installation.
- `clean-code` is always added when a custom list contains an architecture skill or `code-analyze`.
- **Skills for every project** (optional): `--user` / `-User` installs the chosen skills in your user account instead of a project. Remove the project copies afterwards to avoid two versions. The `speckit-*` skills always stay per project, because they depend on `.specify/`.

## Configure

### 1. `sdd.config.json`

**Only what no other file owns.** A fact the code, the seed or an env file already states is read from there, never copied: two places for one fact drift apart. `node .claude/skills/flow-walkthrough/scripts/show-config.mjs` prints what was resolved and where each value came from.

At the project root; your editor validates and completes it through `.specify/sdd.config.schema.json`. Relative paths are relative to the file.

| Section | What to fill in |
|---|---|
| `project` | `name`; `locale` — the language of every generated document (`pt-BR` and `en` are built in) |
| `git` | `baseBranch` — where features start and merge |
| `frontend` | `root` (source), `pages` (router folder), `router`: `next-app-router` \| `manual` \| `none`. A frontend in another repository: a relative path to its checkout |
| `backend` | `root` and `framework`: `nestjs` \| `manual` \| `none`. With `nestjs`, the prefix, Swagger path, health and login routes, login body, session cookie and error body are **read from the code** — write `backend.*` or `auth.*` only to override |
| environments | **read from the env files** of the backend: `.env.test` → `test` (default), `.env` → `local`. The API URL is `http://localhost:<PORT><prefix>` and the frontend URL is `FRONTEND_URL`, from the chosen file only. `environments` in the config only for URLs no env file states |
| `accounts` | `roles` (name → login of a seed account; include **two accounts of the same role** to test foreign data) and `source` (the seed). The agent reads the password in the seed and passes `--password`; `passwordEnv` or `password` exist for other setups |
| `testEmail` / `testEmailEnv` | optional: the only real inbox e-mails may go to during tests. Without it, the addresses in the env file |
| `walkthrough` | `outputDir`, `testDataPrefix`, `designSkill` (default `visual-design`), `domainRules` (your pricing/refund/legal documents), `decisions` (`dbIdsInUrl`, `urlLanguage`, `sentenceCase`), `text.pluralNouns`, and optional `viewports`, `minTouchTargetPx`, `notFoundText`, `selectors.toast`, `sensitiveKeys`, `personKeys`, `codeRules` |

### 2. Constitution

Run `/speckit-constitution` and write the project principles. The bundled `constitution.md` is spec-kit's blank template plus a **Visual Identity** section: for frontend and mobile projects the command also fills audience, primary task and visual principles, and creates `PRODUCT.md`, `DESIGN.md` and the direction history with the design skill; backend-only projects drop the section. The section also states **when the design skill applies**: only to features whose spec has a Design Scope section.

### 3. Table diagrams (Prisma)

```bash
npm i -D prisma-dbml-generator
```

```prisma
// prisma/schema.prisma
generator dbml {
  provider = "prisma-dbml-generator"
  output   = "../dbml"
}
```

`npx prisma generate` now writes `dbml/schema.dbml` — the `tables.source` of the config. Commit it: the table checker compares each feature's planned file with it.

### 4. Git quality modules (optional)

Select only what the repository needs, or use alias `husky` for all three hooks:

```bash
npm i -D husky lint-staged @commitlint/cli @commitlint/config-conventional prettier
npm pkg set scripts.prepare=husky
npm run prepare
npm pkg set scripts.prepush="<repository-owned validation command>"
```

- `commit-message` installs `.husky/commit-msg` and Commitlint. It validates Conventional Commits without downloading packages during the commit.
- `pre-commit` installs `.husky/pre-commit`, lint-staged, and Prettier configs. The neutral default only formats supported staged text files. Add stack-specific lint and related-test commands after confirming those tools accept lint-staged's file list.
- `pre-push` installs a hook that requires and runs `scripts.prepush`. It fails closed when the script is absent, so the repository must define the intended lint, typecheck, related-test, or build behavior explicitly.

The hooks use already-installed packages; they do not download tools during Git operations. Full-project validation belongs in the configured pull-request CI, not in the neutral templates.

### 5. Architecture Decision Records (optional `adr` module)

Use `docs/adr/0000-template.md` for decisions that future work must respect: module and data ownership, contracts, persistence, security boundaries, infrastructure, compatibility, or operational responsibility. The template requires alternatives, consequences, security and privacy impact, migration, validation, rollback, and explicit review triggers.

Keep accepted ADRs immutable. When a decision changes, create the next numbered ADR and mark the previous one as superseded. `docs/adr/README.md` documents the statuses and workflow.

### 6. Architecture rules in ESLint (optional `boundaries` module; NestJS + Prisma)

```js
// eslint.config.mjs
import boundaries from './eslint.boundaries.mjs';
export default [...yourConfig, ...boundaries];
```

`eslint.boundaries.mjs` (needs `npm i -D eslint-plugin-import`) enforces what `backend-modules` teaches:

- only `*.repository.ts` and `adapters/**` import the Prisma client or service;
- a controller never imports a repository (`Controller → Service → Repository`);
- `import/no-cycle`: the module graph stays acyclic (a child never imports its parent; foreign data comes through a port).

Adjust `PRISMA_SERVICE` to your path. Recommended next to it: `@typescript-eslint/no-floating-promises`, `@typescript-eslint/no-explicit-any` and `eqeqeq`.

### 7. The rest

- **`CLAUDE.md`** (or the instruction file of your agent): adapt it — it tells the agent where project facts live and the quality bar.
- **`.github/`**: issue (story, bug) and PR templates; set a specs link in `ISSUE_TEMPLATE/config.yml` if you want one.
- **Captures**: walkthrough captures can be large. Commit the ones that are evidence, or ignore the automatic ones: `specs/**/captures-*/auto/` in `.gitignore`.

## Use: commands at a glance

| Command | What happens |
|---|---|
| `/speckit-constitution` | project principles; for frontend/mobile also the Visual Identity, `PRODUCT.md` and `DESIGN.md` |
| `/speckit-specify <description>` | creates `specs/NNN-name/spec.md`; the spec lists its flows (journeys), the behaviour a refactor must preserve and, when screens change, the Design Scope |
| `/speckit-clarify` | up to 5 targeted questions; after the flows exist, the hook recommends `/speckit-flows`, which lays the changes (`spec-diff`) over the drawing and scripts and records the new base (`spec-mark`) |
| `/speckit-plan` | plan, data model, contracts, page decisions when there is a Design Scope; then the hooks recommend `/speckit-tables` and `/speckit-flows` |
| edit `fluxos.drawio` / `tabelas.planejado.dbml` | commit the generated files first; then edit freely. The next `/speckit-flows` or `/speckit-tables` (or `/speckit-converge`) reads the diff against git, judges each change and applies only what is valid — intent changes are asked, never assumed |
| `/speckit-tasks` | tasks, one walkthrough task per flow script, design tasks when there is a Design Scope |
| `/speckit-analyze` | the report of inconsistencies across spec, plan and tasks; then `/speckit-triage` runs on its own |
| `/speckit-implement` | implementation; the table diagram is regenerated from the real schema |
| `/speckit-converge` | absorbs drawing and diagram edits, then adds the work still missing as tasks |
| walkthrough of a flow | ask the agent to do the walkthrough of `R01` (`flow-walkthrough`); it fills `flows.json`, runs the inventory, scans and captures, fixes, does the second round and closes with `verify-matrix.mjs` |
| review | ask for a review of the branch or PR (`code-analyze`) |

The walkthrough scripts can also run by hand, from the project:

```bash
node .claude/skills/flow-walkthrough/scripts/inventory.mjs --flow R01
node .claude/skills/flow-walkthrough/scripts/scan-code.mjs --flow R01 > specs/001-x/passagem/scan-code-R01.md
node .claude/skills/flow-walkthrough/scripts/show-config.mjs   # what was read, and from where
node .claude/skills/flow-walkthrough/scripts/scan-accounts.mjs --flow R01 --password <seed password>
node .claude/skills/flow-walkthrough/scripts/verify-matrix.mjs specs/001-x/passagem/matrix-R01.md
```

## Skills by block

Each block below follows the same order, so you can compare skills: **what it is** (and its architecture, when it has one) → **what it adds to the project** → **how it helps development** → **when it applies** → **how to use it best** (with example requests) → **everything it carries** (each file and what you find in it).

### Overview of the blocks

```
                      ┌──────────────── always installed ─────────────────┐
                      │  clean-code · code-analyze · flow-walkthrough     │
                      └───────────────────────────────────────────────────┘
 chosen at            ┌─ backend ──► backend-modules
 installation ────────┼─ frontend ─► frontend-modules + visual-design
 (architecture)       └─ mobile ───► mobile-modules   + visual-design

 full kit ──────────► speckit-* (constitution, specify, clarify, checklist, plan,
                       tables, flows, tasks, analyze, triage, implement, converge,
                       taskstoissues)
```

| Block | Skills | Installed | Answers the question |
|---|---|---|---|
| Foundation | `clean-code`, `code-analyze` | always | "is this code good?" / "is there a bug?" |
| Specification workflow | `speckit-*` | full kit | "what are we building, in which order?" |
| Backend | `backend-modules` | `backend` option | "where does this live on the server and who owns the data?" |
| Frontend | `frontend-modules` | `frontend` option | "where does this live in the web app and how does it fetch data?" |
| Mobile | `mobile-modules` | `mobile` option | "the same for the app, plus the device" |
| Visual design | `visual-design` | with `frontend` or `mobile` | "how does it look, and why not like every other AI screen?" |
| Flow walkthrough | `flow-walkthrough` | always | "does the journey really work before the PR?" |

How the skills relate:

```
            clean-code  ◄── every skill uses it for code inside a function
               ▲
   ┌───────────┼──────────────┬──────────────────┐
backend-    frontend-      mobile-          code-analyze ── applies clean-code + only
modules     modules        modules                          the architecture skills installed
               │              │
               └──── visual-design ◄── loaded by plan/tasks/implement when the spec has Design Scope
                          │
                   flow-walkthrough ── its screen scan measures drift from DESIGN.md
```

The three architecture skills never reference one another: a repository that has only a backend never carries frontend rules.

### Foundation block — quality in any code

#### `clean-code`

**What it is.** The technology-neutral quality bar for code **inside** a unit: names, functions, comments, formatting, errors, objects, classes, tests, dependencies, design patterns, refactoring and version control. It condenses *Clean Code* (Robert C. Martin) and the GoF patterns into verifiable rules with stable IDs (`CC-*`). It never decides architecture — storage, transport, boundaries and platform belong to the architecture skills.

**What it adds to the project.** No files in your source tree: it adds a **shared bar** that every agent and every other skill applies, and a review format (`location | rule | evidence | impact | minimum fix | validation`) that makes review comments comparable and actionable.

**How it helps development.**
- Names that reveal intent remove the need for most comments.
- Functions that do one thing at one level of abstraction are easy to test and to change.
- Explicit failure paths (exceptions instead of error codes, controlled `null`) stop bugs from travelling silently.
- The **deletion-first pass** keeps the repository from accumulating unused packages, wrappers and scripts.
- The dependency rule (platform and installed packages first) keeps the project small and secure.
- Safe refactoring (tests first, small steps, never mixed with behaviour changes) lets you improve legacy code without breaking it.

**When it applies.** Writing, changing, reviewing or refactoring any code, in any language. Every other skill depends on it.

**How to use it best.**
- Ask about a concrete piece: *"does `calculateTotal` do one thing?"*, *"suggest names for these three variables"*, *"is this try/catch hiding a failure?"*.
- Before adding a package: *"do we need `axios` or does native `fetch` cover this?"* — the skill checks the platform and what is installed first.
- To refactor: *"write the tests that pin the current behaviour of this function, then refactor in small steps"*.
- For a design pattern: *"is a Strategy justified here, or is an `if` enough?"* — the skill also says when **not** to use a pattern.
- Ask for findings in the review format to get evidence and the minimum fix, not opinions.

**Everything it carries (`reference/`).**

| File | What you find |
|---|---|
| `names.md` | intention-revealing names, avoiding disinformation, pronounceable and searchable names, class vs method naming |
| `functions.md` | small functions, one thing, one level of abstraction, few arguments, no flag arguments, no hidden side effects, command–query separation |
| `comments.md` | when a comment is legitimate (intent, warning, legal) and when the code must speak instead |
| `formatting.md` | vertical density and distance, ordering, horizontal width, team rules |
| `error-handling.md` | exceptions instead of codes, context in errors, no `null` returns or arguments, converting `null` at the edge |
| `objects-and-data.md` | objects hide data and expose behaviour; data structures expose data; Law of Demeter |
| `classes.md` | small cohesive classes, single responsibility, organising for change |
| `boundaries.md` | wrapping third-party code only to create a real boundary; learning tests |
| `clean-tests.md` | F.I.R.S.T. tests, one concept per test, readable arrange–act–assert, deterministic data |
| `complexity-and-dependencies.md` | how to decide a new layer, abstraction or package; built-ins first; removal |
| `design-patterns.md` | the GoF patterns most used in TypeScript projects, each with when to use and when not to |
| `design-and-concurrency.md` | simple design rules and concurrency pitfalls |
| `refactoring.md` | refactoring catalogue, safety net, small steps, separating refactor from behaviour change |
| `smells.md` | the code-smell catalogue with the rule each smell breaks |
| `version-control.md` | commit size, message, branch hygiene, review collaboration |
| `review-checklist.md` | the normative index of every `CC-*` rule with how to verify it |

#### `code-analyze`

**What it is.** A code-review method. It hunts **real bugs**, **flow problems** and **inconsistencies** (code versus spec, contract versus screen, rule versus message), runs a deletion and necessity pass, and measures the change against `clean-code` plus **only** the architecture skills installed in the repository.

**What it adds to the project.** A repeatable review: the same process for every PR, findings classified by severity, an explicit statement of what blocks the merge, and the distinction between new problems and pre-existing ones.

**How it helps development.**
- It finds the defects that tests usually miss: error paths, forgotten `await`, read-modify-write races, external calls inside transactions, filters that disappear, pagination totals with different filters, routes without a guard, types that lie.
- It finds flow problems: dead ends, missing or out-of-order steps, invalid state transitions, decision outcomes without handling.
- It catches drift between what was promised (spec, flows, contract) and what was built.
- It keeps the PR honest: no praise for added machinery without a current consumer.

**When it applies.** "Review this PR", "analyse this module", "is there a bug here?", "write the review report".

**How to use it best.**
- Give the base and the branch, or the PR number, and where the spec and the flow scripts are: *"review the branch `feat/enrollment` against `main`, spec in `specs/012-enrollment`"*.
- Ask for the output you need: a full report, inline review comments, or only blocking issues.
- Ask it to confirm by running tests or reading library code when a claim depends on library behaviour.

**Process.** Size and shape of the change (written versus generated code) → read whole files and callers → read the intention (spec, contract, scripts, flowchart, issue, PR) → bugs → flow problems → inconsistencies → deletion and necessity pass → bar of the installed skills → confirm before stating → new or pre-existing → classify and say what blocks.

**Everything it carries.** `SKILL.md` (process, where bugs hide, flow problems, inconsistencies, classification and output formats) and `reference/checklist.md` (the item-by-item checklist that also covers what the bar says to avoid even when there is no bug).

### Specification workflow block — Spec Kit

**What it is.** [GitHub Spec Kit](https://github.com/github/spec-kit) commands plus the kit's own additions (`speckit-flows`, `speckit-tables`, `speckit-triage` and the kit steps inside the standard commands). It turns a feature from an idea into a spec, a plan, tasks and code, with the artifacts kept in `specs/NNN-name/`.

**What it adds to the project.** `.specify/` (scripts, templates, constitution, extension hooks), `sdd.config.json`, and per feature: `spec.md`, `plan.md`, `data-model.md`, `contracts/`, `research.md`, `quickstart.md`, `tasks.md`, `checklists/`, and when they apply `fluxos.drawio`, `roteiros/R##-*.md` and `tabelas.planejado.dbml`.

**How it helps development.**
- Decisions are written before code, so the agent stops improvising scope.
- The constitution makes project principles part of every plan (Constitution Check).
- Flows and table diagrams are editable by you and synchronised back into spec and tasks.
- Analyze plus triage catch inconsistencies before implementation, as a menu of decisions.
- Converge keeps code and artifacts aligned after changes.

**When it applies.** Every feature, refactor or change worth a spec.

**Each command, what it produces and how to use it best:**

| Command | Produces | Use it best |
|---|---|---|
| `speckit-constitution` | `.specify/memory/constitution.md`; with frontend/mobile also Visual Identity, `PRODUCT.md`, `DESIGN.md`, design history | run once at the start; any later change of principle is an amendment with version and reason |
| `speckit-specify` | `spec.md` with user stories, acceptance scenarios, requirements, success criteria, assumptions; **Design Scope** when screens change; `checklists/requirements.md` | describe the result for the person, not the technical solution; for a refactor state the behaviour that must not change |
| `speckit-clarify` | up to 5 targeted questions, answers written into the spec | use when scope, security or UX is open; skip it when nothing material is ambiguous |
| `speckit-checklist` | a checklist that tests the **quality of the requirements** on one theme (UX, security, API…) | think of it as unit tests for the spec, not for the code |
| `speckit-plan` | `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, Constitution Check; page decisions with Design Scope | read the Constitution Check carefully: violations surface here, cheap to fix |
| `speckit-tables` | `tabelas.planejado.dbml` for dbdiagram.io, with a check against the current schema | only when the database changes; commit the generated file, then edit it freely |
| `speckit-flows` | `fluxos.drawio` (process map + one page per journey) and `roteiros/R##-*.md`; screen split and navigation decisions; one walkthrough task per script | edit the drawing after committing it; the next run judges your edits and propagates the valid ones |
| `speckit-tasks` | `tasks.md` ordered by dependency, grouped per story, with parallel markers; design tasks with Design Scope | check that each story is independently testable |
| `speckit-analyze` | read-only report of duplication, ambiguity, gaps, constitution conflicts | always run it before implementing |
| `speckit-triage` | menu with one question per finding, options with the recommended first; applies your choices | runs automatically after analyze |
| `speckit-implement` | the code, task by task, marking `[X]` | one feature at a time; stop at phase checkpoints |
| `speckit-converge` | new tasks for work still missing after edits or drift | after editing drawio/dbml, or when code moved away from the plan |
| `speckit-taskstoissues` | GitHub issues from tasks (deprecated) | prefer not to use it |

**Design trigger.** When `spec.md` has a **Design Scope** section (`new-screen`, `screen-change` or `identity-change`, the screens, the page family and the intent), plan, tasks and implement load the design skill named in `walkthrough.designSkill`; without it, they never load it. An `identity-change` is a constitution amendment and needs the owner's approval.

### Backend block

#### `backend-modules` (NestJS + Prisma)

**What it is — the architecture.** One canonical arrangement for a NestJS + Prisma server, so that "where does this file live, who owns this table, how do two modules write together" always has the same answer.

```
src/
└── <module>/                      one owner per business area (folder name = the domain)
    ├── <module>.module.ts         wiring: imports, providers, exports
    ├── <module>.controller.ts     HTTP boundary: route, DTO validation, guard, Swagger
    ├── <module>.service.ts        business rule: decides, orchestrates, throws
    ├── <module>.repository.ts     data access: the only place that queries its tables
    ├── <module>.tokens.ts         injection tokens of the ports it consumes (if any)
    ├── <module>.jobs.ts           queue or schedule (if any)
    ├── dto/                       input and output shapes, closed
    ├── ports/                     interfaces of data it needs from other owners
    ├── adapters/                  implementations of other modules' ports it provides
    ├── helpers/                   pure domain functions
    └── <submodule>/               growth by subdomain, with its own complete set (max two levels)

Controller ──► Service ──► Repository ──► Prisma        (never inverted, never skipped)
module A ──port──► adapter of owner B                   (graph acyclic; child never knows parent)
```

- **Flat set by suffix**, one controller, one service and one repository per folder; never `services/`, `controllers/`, `repositories/` folders.
- **One owner per table**; data of another domain comes through a port declared by the consumer and an adapter of the owner.
- **A transaction never crosses modules**; two owners writing together is solved in the design: an aggregate, stages, or a consequence after commit (outbox when delivery cannot be lost).

**What it adds to the project.** The module shape above, a fixed operation vocabulary (`findAll`, `findOne`, `findById`, `create`, `update`, `delete`, then purpose names), Prisma schema conventions, review rules with IDs `BM-*`, and — with the optional `boundaries` project module — ESLint rules that enforce the layers and the acyclic graph.

**How it helps development.**
- You always know where to put a new file and where to find an existing one.
- Business rules are testable without HTTP or a database.
- Changes in one area do not ripple into others, because ownership is explicit.
- Authorization by resource and tenant, filtered in the query, closes the most common data leaks.
- Performance work follows a ladder (measure → trim → batch → paginate → index → cache) instead of guesses.
- Migrations stay backward and forward compatible, so deploys and rollbacks are safe.

**When it applies.** Creating or changing a route, service, repository, DTO, module or schema; deciding a folder or a submodule; a slow query, N+1, over-fetching, pagination, an index; cache, queues, scheduled jobs, rate limiting; personal data; releases.

**How to use it best.**
- *"Which module owns the `enrollments` table, and how does `certificates` read it?"* — ownership first, then the port.
- *"I need to create an order and reserve stock in one go"* — the skill designs stages or an aggregate instead of a crossing transaction.
- *"This listing is slow"* — ask it to measure first and follow the ladder in `queries.md`.
- *"Measure the `payments` module against the skill"* — legacy code is measured, producing a list of divergences; it is never used as the model.
- In legacy code, accept the order the skill imposes: authorization, tenant isolation and secrets first; structure gradually.

**Everything it carries (`reference/`).**

| File | What you find |
|---|---|
| `module-anatomy.md` | the flat set, what goes in each file (controller, service, repository, tokens, jobs), support folders, why flat beats per-layer folders, checklist |
| `submodules.md` | when a second responsibility becomes a named submodule, how parent and child talk, the two-level limit |
| `table-ownership.md` | one owner per table, ports declared by the consumer, adapters of the owner, reading against the arrow |
| `cross-module-writes.md` | transaction as the consistency boundary; question through the port, write by the owner, consequence afterwards; stages, compensation, outbox |
| `operation-vocabulary-and-order.md` | the fixed operation names, purpose names, the order of steps inside a service |
| `prisma-modeling.md` | naming (`PascalCase` model, `snake_case` table), keys, time in UTC, enums, relations, compatible migrations |
| `queries.md` | the performance ladder: measure, trim the `select`, batch instead of N+1, paginate in the database with the total from the same filters, index |
| `cache-and-queues.md` | Redis for cache, queues and counters: owner, key, expiry, invalidation; jobs with ids-only payloads; idempotency |
| `security.md` | guard on every route, authorization by subject/action/resource/tenant, closed DTOs, secrets, rate limits, error bodies |
| `personal-data.md` | inventory of personal fields, purpose, retention, deletion or anonymization, audit without full snapshots |
| `versioning-and-releases.md` | compatible evolution of contracts and events, deprecation, release observability |
| `review-checklist.md` | every `BM-*` rule with its verification level (static, unit, integration, operational) |
| `worked-example/` | one fictional domain (courses, lessons, enrollments) written in full: architecture, data and security, operations |

### Frontend block

#### `frontend-modules` (React + Next.js App Router)

**What it is — the architecture.** One canonical arrangement for a React + Next.js (App Router) frontend with TanStack Query, zod and react-hook-form, organised along two axes taken from the Nx library taxonomy: **scope** (the API resource) × **type** (the role of the code). No monorepo or Nx tooling is required.

```
src/
├── app/                          route and shell only: reads params, renders a feature
├── <scope>/                      one per API resource (courses, enrollments…)
│   ├── feature-<journey>/        the screens of one use case + interaction state + screen hook
│   ├── data-access/              API calls, key factory, query and mutation hooks, schemas
│   ├── ui/                       presentational components: props in, events out, never fetch
│   └── util/                     pure functions: formatting, labels, display calculations
└── shared/
    ├── data-access/              the single transport + the client generated from OpenAPI
    ├── ui/                       neutral design system
    └── util/

feature ─► ui, data-access, util      (never another feature)
ui ─────► ui, util
data-access ─► own scope + shared, util
```

**What it adds to the project.** The folder shape, import boundaries enforced by lint at `error` (`eslint-plugin-boundaries` or `@nx/enforce-module-boundaries`), a contract generated from the backend's OpenAPI, a single transport that filters API errors once, the rules for Server/Client Components, URL state and browser security, and review rules `FM-*`.

**How it helps development.**
- "Where does this live?" has one answer: the path is the scope plus the type.
- Journeys never stitch each other, so a change in one screen does not break another.
- One cache key per resource, with one owner, ends stale-data bugs after mutations.
- The backend stays the authority on rules; the screen only shows and validates format, so the frontend cannot be the weak point.
- Contract generated from OpenAPI catches backend changes at compile time.
- Security defaults (httpOnly cookie, no secrets in `NEXT_PUBLIC_*`, validated redirects, CSP) are built in.

**When it applies.** Creating or changing a page, route, journey, component, hook, API call, query key, form, zod schema, filter state, folder or import rule; deciding Server or Client Component; what goes in the URL; how to combine data of two resources; errors, loading and security.

**How to use it best.**
- *"Create the enrollment journey"* — it becomes `enrollments/feature-enrollment/` with its `data-access`.
- *"Do this filter in the URL?"* — identity in the path, shareable state in the query; never sensitive data or a list of ids.
- *"I need the course name in each enrollment row"* — the skill's order: comes ready from the API before any client-side join.
- *"Measure the orders screen against the skill"* — produces a list of divergences; the existing screen is never the model.
- Do not create `ui/` or `util/` before they have content; do not add `memo` without the Profiler showing pain.

**Everything it carries (`reference/`).**

| File | What you find |
|---|---|
| `module-anatomy.md` | the scope × type tree, what each folder holds, area scopes for screens that only compose, naming |
| `boundaries.md` | the type and scope rules, how to configure the lint at `error`, firing each rule against a violation before adopting it |
| `contract.md` | keeping frontend and backend in sync across repositories: OpenAPI generation, diff, compatibility window |
| `data-and-state.md` | one owner per kind of state: server (TanStack Query with key factory), URL, form (react-hook-form + zod), interaction (screen hook) |
| `urls-and-routes.md` | the two roles of the URL, route files as shells, what never goes in the URL |
| `components.md` | one component, one thing; style through `cva` variants and theme tokens; composition without appearance `className`s |
| `errors-and-feedback.md` | the backend owns refusal messages, filtered once in the transport; loading, empty, error with retry; feedback next to the action |
| `security.md` | tokens, secrets, server-only modules, escaping, `href` and redirects, CSP and headers |
| `privacy-and-browser-storage.md` | personal-data inventory, what may live in storage and telemetry, consent, retention |
| `testing-and-release.md` | the cheapest test that proves each rule: unit, component, integration, E2E; release checks |
| `versioning-and-releases.md` | generating and diffing API clients, deprecation windows |
| `review-checklist.md` | every `FM-*` rule with its verification level |
| `worked-example.md` | one fictional domain (courses, lessons, enrollments) written in full in this shape |

### Mobile block

#### `mobile-modules` (React Native + Expo)

**What it is — the architecture.** The same scope × type arrangement as the frontend, for an iOS and Android app built with React Native, Expo (development builds), Expo Router, TanStack Query, react-hook-form + zod and first-party Expo modules, plus one extra type for the device: `platform`.

```
src/
├── app/                              route files and shell only (Expo Router)
├── <scope>/                          one per API resource
│   ├── feature-<journey>/
│   ├── data-access/                  API calls, keys, hooks, local persistence of that resource
│   ├── ui/
│   └── util/
├── <area>/feature-<journey>/         area scope: screens that only compose (e.g. sign-out)
└── shared/
    ├── data-access/api/              the single HTTP client, error filter and session
    ├── platform/<capability>/        domain-free driver per device capability (camera, push, storage…)
    ├── ui/
    └── util/

feature ─► ui, data-access, util, platform     (never another feature)
platform knows no domain; data-access gives the capability its business meaning
```

**What it adds to the project.** The folder shape with `platform` drivers, lint boundaries, types generated from OpenAPI, navigation and deep-link rules (verified Universal/App Links, one allowlist), the offline and storage model, the security model of a public client (OWASP MASVS areas), release rules for stores and OTA, and review rules `MM-*`.

**How it helps development.**
- Device APIs behind drivers make features testable and replaceable per OS.
- Offline stops being accidental: it is a product decision with an explicit list, expiry and erasure at logout.
- Tokens never sit where JavaScript persists them; sign-in uses PKCE in the system browser.
- Permissions asked in context, with denial as a journey state, avoid prompt loops and store rejections.
- Accessibility (VoiceOver, TalkBack, font scaling, 44 pt / 48 dp targets) and performance measured in release builds are part of done.
- Native changes ship through the stores, OTA only for compatible JavaScript and assets.

**When it applies.** Creating or changing a screen, route, journey, hook, API call, form, navigation or deep link; permissions, camera, push, secure storage, local database, files, biometrics, connectivity; offline; releases.

**How to use it best.**
- Decide product questions in the spec first: *what is stored offline, for whom, for how long; which permissions; how long old versions are supported*.
- *"Add QR scanning to check-in"* — the skill puts the camera behind `shared/platform/camera`, treats the scanned value as hostile input and gives a non-camera alternative.
- *"Open the course from a push notification"* — one allowlist for links, pushes and scanned codes; the API re-authorises after opening.
- Ask for proof on a real device in a release build for camera, push, links, biometrics and storage.

**Everything it carries (`reference/`).**

| File | What you find |
|---|---|
| `module-anatomy.md` | the tree, scopes and area scopes, what each type holds, the `platform` type |
| `boundaries.md` | type and scope import rules enforced by lint, proven against a violation |
| `contract.md` | the API as authority; types generated from OpenAPI; only the data layer imports them |
| `data-and-state.md` | TanStack Query with key factory, mutations that invalidate the owner's keys, screen hooks, forms, single-flight session refresh |
| `navigation-and-deep-links.md` | route files as shells, identity in the path, schema-validated params, Universal Links and App Links, allowlist |
| `offline-and-storage.md` | offline as a product decision; what is stored, namespace per account, expiry from the API, erase at logout, transactional sync |
| `device-capabilities.md` | drivers for camera, notifications, connectivity, secure storage, SQLite, files, biometrics; permission in context |
| `components-accessibility-and-performance.md` | one component one thing, accessibility for every control, performance measured in release builds |
| `errors-and-feedback.md` | API messages filtered once; loading, empty, error with retry and offline on every read; double submission blocked |
| `security.md` | public client threats by asset and MASVS area: tokens, PKCE, logs, screenshots, links |
| `privacy.md` | data and SDK inventory, store declarations, consent, retention, deletion |
| `testing-and-release.md` | test levels, real-device proof, store and OTA releases |
| `versioning-and-releases.md` | installed clients live for months: compatible APIs, minimum supported version |
| `review-checklist.md` | every `MM-*` rule with its verification level |
| `worked-example.md` | one fictional domain (courses, lessons, enrollments) written in full for the app |

### Visual design block

#### `visual-design`

**What it is — the architecture.** A design system **decision process**, not a component library. Generated interfaces repeat palette, type and composition because nothing in the project records a visual decision, so every session starts from the model's defaults. The skill fixes the root cause: it decides the identity once, records it where code and agents read it, builds from it and watches for drift.

```
                   ┌──────────── where the decision lives ────────────┐
constitution.md ─► │ Visual Identity: audience, primary task,          │  principles + reasons
                   │ visual principles, when the skill applies         │
PRODUCT.md ──────► │ positioning, tone, concrete reference, evidence   │  words
DESIGN.md ───────► │ tokens (color, type, space, radius, depth,        │  normative values
                   │ motion), components, Direction, Known Gaps        │
design-history ──► │ every approved and discarded direction            │  memory
                   └───────────────────────────────────────────────────┘
spec Design Scope ─► plan (page decision) ─► tasks ─► implement (tokens only) ─► scan
```

**The flow of the skill.**

```
1. Enter ────► what is already true? DESIGN.md exists → reuse it
               legacy code without DESIGN.md → extract-tokens writes a draft, you confirm
2. Direction ─► brief + domain exploration → roll-direction samples candidates
               → at least 2 committed directions on a named axis + "the usual" → you approve one
3. Contract ──► constitution (Visual Identity) + PRODUCT.md + DESIGN.md
               → render-specimen (approve by eye) → validate-design-md
4. Build ─────► each page decided by page-anatomy + the family pattern; only DESIGN.md tokens
5. Review ────► design critique first, then the screen scan of the walkthrough
6. Learn ─────► each correction becomes a class rule with its reason
```

**What it adds to the project.** `DESIGN.md`, `PRODUCT.md`, the Visual Identity section of the constitution, `.specify/memory/design-history.json`, local font files with their licenses when a type pair ships with the kit, and the page decisions recorded in `plan.md`.

**How it helps development.**
- Each product gets its own palette, type and motion instead of the defaults every generated interface converges to.
- Visual values have one source; a component never invents a color or a size.
- New screens follow a recipe of their page family (events, institutional, ERP, finance, kanban), so nothing is left to the model's default: frame, sections, item anatomy, motion.
- Boldness from 1 (sober, institutional) to 5 (marketplace with banners, carousels and choreographed motion) is chosen with observable criteria, not adjectives.
- Accessibility (WCAG 2.2 AA) is a hard gate; the scan measures contrast, focus, line length and drift automatically.
- Corrections become rules, so the same mistake does not come back next session.

**When it applies.** Automatically when the spec has **Design Scope**; also when you ask for something visual: *"it looks generic"*, *"make the landing bolder"*, *"pick the palette"*, *"review this screen against our identity"*, *"extract the tokens from this legacy code"*.

**How to use it best.**
- **New project:** let `/speckit-constitution` create the contract; approve the direction by looking at the specimen, not at a list of hex codes.
- **Existing project:** document what exists first (draft `DESIGN.md`), then decide to **refine** (merge near-duplicate values, fix contrast) or **redesign** (new direction). Start with the most used screen.
- Name the page family: *"improve the orders list using the ERP pattern"*, *"build the festival page with the events pattern at boldness 5"*.
- "Change this screen" is a page decision inside the identity; "change the colors / be bolder" is an identity amendment that needs your approval.
- Say why when you correct something ("no shadow here, the cards are data, not objects") — the Learn step turns it into a rule.

**Never waived.** WCAG 2.2 AA; no visual value outside `DESIGN.md`; nothing downloaded (fonts are local, OFL); "the usual" is shown for comparison, never recommended.

**Everything it carries — `reference/`.**

| File | What you find |
|---|---|
| `direction.md` | the brief, domain exploration, the seeded roll, the six-block proposal (thesis, own world, story, first fold, form, finish), the self-similarity test, approval and history |
| `boldness-scale.md` | levels 1 to 5, each with four observable signals; density as its own axis |
| `design-contract.md` | what goes in the constitution, `PRODUCT.md` and `DESIGN.md`; new versus legacy projects; extraction rules |
| `design-md-spec.md` | the `DESIGN.md` format (open format plus the kit profile) and every validator rule |
| `page-anatomy.md` | everything that composes a page, in decision order: purpose and register, skeleton, navigation, first screen, the vocabulary of sections, component anatomy, surface, motion, interaction and states, responsive, how to record a page decision |
| `color.md` | palette strategy, roles, contrast, dark mode, state colors |
| `typography.md` | pairing, scale, measure, weights, numbers |
| `layout-and-space.md` | grid, rhythm, spacing scale, density, alignment |
| `motion.md` | motion per role, durations, easing, reduced motion, what never moves |
| `imagery.md` | photography, illustration, icons, aspect ratios, art direction |
| `ux-writing-and-states.md` | interface copy, empty/loading/error states, missing content and actions without a backend |
| `mobile.md` | visual rules specific to apps |
| `anti-patterns.md` | the dated clusters where generated design converges, as signals |
| `review-checklist.md` | critique-first design review, then how to scan a page (including static pages) |
| `learn.md` | how a correction becomes a class rule and where it is recorded |
| `provenance.md` | where every adapted rule came from and how conflicts were resolved |

**Everything it carries — `library/`.**

| Item | What you find |
|---|---|
| `catalog.md` / `catalog.json` | eight kit-authored archetypes from boldness 1 to 5 across four surface modes, each with `DESIGN.md`, an offline `preview.html`, local fonts and when to use or avoid it |
| `patterns/README.md` | how to use a composition recipe and the shared format (purpose, frame, sequence, first screen, anatomy, motion map, responsive, variations, traps) |
| `patterns/events.md` | discovery, listing and event/festival pages: sections, event card, city tiles, promotions, line-up, motion per boldness |
| `patterns/institutional.md` | service-first, story-led and front-page leads; quick access, key numbers, news and agenda, data panels |
| `patterns/erp.md` | list report, record page, work dashboard, data table anatomy, row heights by density, filters and bulk actions |
| `patterns/finance.md` | money app (balance, movements, quick actions) versus financial product site (long persuasion pages, calculators, security) |
| `patterns/kanban.md` | board, columns, card anatomy, table view, card detail, drag motion with a keyboard alternative |
| `palettes.json`, `type-pairs.json` | licensed starting points with measured contrast; never copied verbatim |
| `font-licenses.json` | license of each family |
| `clusters.json` | dated clusters of generated-design traits |
| `text-tells.pt-BR.json` | generated-text tells in Brazilian Portuguese |

**Everything it carries — `scripts/`** (Node 22+, no dependencies) **and `templates/`.**

| Item | What it does |
|---|---|
| `extract-tokens.mjs` | reads an existing codebase and writes a draft `DESIGN.md` |
| `roll-direction.mjs` | seeded, reproducible candidates diverging on a named axis, skipping the last approved direction; says which fonts the kit ships |
| `render-specimen.mjs` | offline HTML specimen of a `DESIGN.md` (type, color, components in their states) |
| `validate-design-md.mjs` | format, kit profile, contrast and the purpose gate for catalogued clusters |
| `templates/DESIGN.md`, `templates/PRODUCT.md` | blank contracts to fill |

### Flow walkthrough block

#### `flow-walkthrough`

**What it is.** A manual test battery **with fixes** for each user journey, run before the PR: walk every screen and route of the flow, find defects and absences, fix them on the spot, repeat until a round finds nothing new, and only then ask for the PR. Scripts give full coverage and raw material; people (and the agent) judge.

**What it adds to the project.** Per flow, in `specs/<feature>/<walkthrough.outputDir>/`: the matrix `matrix-R##.md` (screens and routes × the 18 points), scan reports, captures at each viewport, and the closing check. It reads the project from `sdd.config.json`, the code, the seed and the env files.

**How it helps development.**
- Defects are found and fixed before review, not by the user in production.
- Absences (no edit, no cancel, no way back) are caught, not only broken things.
- Security and privacy are tested with two accounts of the same role, not assumed.
- Captures are looked at one by one on phone and wide desktop; "not broken" is not "good".
- The design scan measures contrast, focus, moving media, line length and drift from `DESIGN.md`.
- The second round proves the fixes did not create new problems.

**When it applies.** "Do the walkthrough of R01", "is the flow complete?", "is anything missing in this flow?", "can I open the PR?". `/speckit-tasks` creates one walkthrough task per script.

**How to use it best.**
- Keep `sdd.config.json` complete (frontend, backend, accounts with two of the same role, viewports) and both apps running.
- Do not accept "checked from the code" or "measured and passed": the rule requires the screen path walked and the capture looked at.
- Require the second round, and the closing `verify-matrix` with no failure.
- Out of scope only by your decision, recorded in the matrix.

**The 18 points.**

| # | Point |
|---|---|
| 1 | Happy path and stress run for real |
| 2 | Cross-check: every screen and route listed and walked |
| 3 | Second round until no new finding |
| 4 | Absences: create, read, edit, delete, cancel, undo, back, leave |
| 5 | Path to the page without typing the URL |
| 6 | Floating notice only when needed; feedback next to the action |
| 7 | Short text, spelling, sentence case, plurals |
| 8 | Locale formats: currency, dates, numbers |
| 9 | States: empty, loading, error with retry, no permission, expired session, network down, double click, two tabs |
| 10 | Clear errors from the catalog; a load failure never becomes an empty list |
| 11 | Phone: no horizontal scroll, touch targets, nothing covered — by reviewed capture |
| 12 | Wide desktop: hierarchy, alignment — by reviewed capture |
| 13 | Accessibility: labels, names on icon buttons, focus, no nested interactive elements |
| 14 | Security and data: foreign data blocked (two accounts), limits, `no-store`, redirects, headers |
| 15 | Rule on the server, with a test |
| 16 | Clean URLs, no personal data, ids per project decision |
| 17 | Resolve in the walkthrough, not only record |
| 18 | Before the PR: documents up to date, screens shown, PR only on request |

**Protocol (gates in order).** Setup → inventory (matrix from the code) → code reading → script on the screen → absences → scans → captures looked at + design skill → fixes with tests → second round → closing with `verify-matrix` → PR only on the owner's request.

**Everything it carries.**

| Part | What you find |
|---|---|
| `reference/points.md` | the 18 points in detail, including the full security and data list |
| `reference/protocol.md` | the gates, what closes each one, what does not count as evidence |
| `reference/files.md` | the files a walkthrough produces and where |
| `reference/script-layer.md` | what the scripts add and why they never replace judgement |
| `inventory.mjs` | builds or updates the matrix from the code (screens and routes of the flow) |
| `verify-matrix.mjs` | checks the matrix before closing |
| `show-config.mjs` | prints every resolved setting and where it came from |
| `scan-code.mjs` | static scan of the flow's screens and components, plus the project rules in `walkthrough.codeRules`; lists what must be looked at |
| `scan-api.mjs` | calls the routes of the flow (public or with a token) and looks for data that must not leave the API: personal ids, e-mails, documents, secrets, internal fields |
| `scan-security.mjs` | password or file routes without attempt limits, unvalidated id parameters, API and screen headers with and without a session, documentation route |
| `scan-accounts.mjs` | every call of the scenario × every test account, with the whole response, so foreign-data access and refusal messages can be read |
| `scan-screens.mjs` | opens each screen headless at each viewport: layout, touch targets, accessibility, contrast, line length, design drift from `DESIGN.md`; also static sites through `file://` |
| `capture.mjs`, `screen-probe.js`, `serve-probe.mjs` | captures at exact widths without an extension; the in-page probe; a local server for the probe |
| `scripts/lib/` | dependency-free headless browser (CDP), NestJS reading, scenario loading, matrix, text and design rules |

## UI and UX workflow

How to use the kit to design web and mobile journeys that people can find, understand, complete, and recover when something goes wrong. The kit does not choose a product behavior for you. It supplies a repeatable process, technical boundaries, accessibility requirements, and evidence gates. Product decisions remain in the feature spec.

### What good UI and UX mean here

A journey is ready only when:

- a representative person can find its entry point;
- each screen has one clear purpose and a visible next action;
- back, cancel, retry, interruption, and return behave deliberately;
- loading, empty, error, offline, unauthorized, and unsupported-version states have a safe exit;
- the critical task works with keyboard or device assistive technology;
- measurements exist per task instead of only as a product-wide average;
- a second walkthrough finds no new defect.

A list of screens, routes, or components is not a journey. A journey starts with a user trigger and ends with an observable result.

### End-to-end workflow

**1. Specify the user outcome.** Run `/speckit-specify`. For each user story record: actor and goal; trigger and final observable result; acceptance scenarios; access and privacy boundary; empty, error, offline, interruption, and recovery cases; measurable outcome. When screens are created or changed, the spec also records the **Design Scope**. Do not prescribe layout, framework components, database fields, or implementation details in the spec.

**2. Plan contracts and platform constraints.** Run `/speckit-plan`. Decide: which API owns each rule and authorization decision; which state belongs in the URL, server cache, device storage, or interaction state; supported devices, viewports, and assistive technologies; whether offline behavior exists and exactly what it stores; which permissions and device capabilities the journey needs; compatibility, rollout, and rollback expectations. Use `frontend-modules` for React + Next.js and `mobile-modules` for React Native + Expo. They define engineering boundaries, not the product's navigation labels or business behavior.

**3. Draw the full journey.** Run `/speckit-flows` after the plan. `fluxos.drawio` is the detailed journey source and `roteiros/R##-*.md` is its executable summary. The drawing must include:

- every screen and the information it presents;
- every field, option, and visible button;
- user and system actions;
- decisions with every exit labelled;
- exact or proposed safe error messages;
- external effects such as e-mail, payment provider, or another role;
- return, retry, cancellation, and hand-off to another journey;
- accessibility and offline alternatives where applicable.

Keep technical mechanics out of screen copy unless they change the person's decision. A cursor, idempotency key, cache key, transaction, or opaque identifier belongs in the contract and evidence, not the primary interface.

**4. Inspect learnability before implementation.** Use a cognitive walkthrough with product, design, engineering, support, and operations when relevant. At every step ask:

1. Does a first-time user have the right goal here?
2. Can they find the correct action?
3. Will they understand what that action does?
4. After acting, can they tell whether progress or success happened?

Record the problem at the step where it occurs. Do not solve a navigation problem with explanatory text if the action itself can be made obvious. Reference: [Nielsen Norman Group, cognitive walkthroughs](https://www.nngroup.com/articles/cognitive-walkthroughs/).

**5. Test navigation labels and hierarchy.** When a feature creates or changes primary navigation, run tree testing before fixing tabs, menus, or categories. Give participants a goal without naming the destination, for example: "You need the ticket for tonight's event. Where would you go?" Record first destination, final destination, success without help, backtracking, and abandonment with the label that caused it. Do not create an empty destination for a future feature. Do not mix a staff operation with participant navigation unless users and access rules prove that arrangement. Reference: [Nielsen Norman Group, tree testing](https://www.nngroup.com/articles/tree-testing/).

**6. Prototype only what needs learning.** Use Figma, draw.io, or a lightweight interactive prototype. Prototype the decision and transition, not every pixel. Prototype when you need to learn whether people find an entry point; whether a label or grouping is understood; whether a form has unnecessary decisions; whether status and recovery are clear; whether staff can repeat a task under pressure. The draw.io flow remains the source of the agreed journey. A prototype is test material, not a second requirements source.

**7. Test realistic tasks.** Observe representative people completing a task without step-by-step instruction. Use a short form or spreadsheet with:

| Field | What to record |
|---|---|
| task | outcome requested, without button names |
| profile | visitor, customer, operator, staff, administrator |
| device and viewport | actual device/browser and relevant settings |
| completion | completed without help, with help, or not completed |
| first destination | correct or incorrect |
| time | total, and p95 when the sample supports it |
| errors | count and step |
| recovery | recovered without help or not |
| interruption | background, refresh, lost network, expired session, or restart |
| accessibility | keyboard/screen reader/font scaling result |
| finding | observable evidence, impact, smallest correction, regression test |

Do not record a participant's real name, e-mail, payment, ticket, QR code, credential, or other unnecessary personal data. Usability requires observing representative users performing realistic tasks: [Nielsen Norman Group, Usability 101](https://www.nngroup.com/articles/usability-101-introduction-to-usability/).

**8. Turn findings into tasks.** Run `/speckit-tasks`, then `/speckit-flows` to ensure one walkthrough task per script. A useful task names the journey or rule it proves; the exact file or artifact; happy path, stress, access, and absence cases; the expected user-visible result; the test or evidence required. Do not create a task such as "improve UX". Split it into observable work, such as preserving filters on return, announcing an async result, or rearming a scanner after a valid read.

**9. Decide the visual identity before building screens.** The journey decides what the screen must do; the visual identity decides how it looks and sounds, once for the whole product. With the design skill (installed with `frontend` and `mobile`):

1. **Constitution** — `/speckit-constitution` records audience, primary task and visual principles in Visual Identity.
2. **Direction** — the skill presents at least two committed directions diverging on a named axis, plus "the usual" for contrast; you approve one, recorded with its seed and the defaults it rejects.
3. **`DESIGN.md`** — tokens, components and Direction of the approved choice, validated by `validate-design-md.mjs`; `PRODUCT.md` keeps positioning, tone and the evidence the product may show.
4. **Page decision** — for each screen of a spec with Design Scope, `page-anatomy.md` and the family pattern (events, institutional, ERP, finance, kanban) decide frame, sections, item anatomy and motion.
5. **Build** — screens use only the tokens; a new value is a decision in `DESIGN.md`, not in a component.
6. **Walkthrough design scan** — `scan-screens` compares every screen with `DESIGN.md` and with the recurring generated-interface clusters (step 11).

**10. Implement with the architecture skill.** For web: start with Server Components and keep route files as shells; put a journey in `feature-*`, presentation in `ui`, API/cache ownership in `data-access`, and pure logic in `util`; put shareable filters in the URL and keep sensitive/transient state out; preserve keyboard, focus, labels, zoom, and status announcements. For mobile: keep route files as shells and journeys in `feature-*`; put device APIs behind domain-free `shared/platform` drivers; request permissions in the context of the action; use development/release builds for native evidence; design offline behavior explicitly and never persist private server state by accident.

**11. Walk through, fix, and repeat.** Use `flow-walkthrough` for every R##. It checks function, access, visual behavior, absence cases, API, security, accounts, and device states. Its screen scan also measures contrast, focus, moving media and drift from `DESIGN.md`; only WCAG AA criteria and the explicit kit floor block, style findings are fixed or waived with a reason in `DESIGN.md`. The first pass is not approval. Fix every finding or record an explicit product decision, add a regression test when mechanical, and run a second pass until no new finding appears.

### Web checklist

- [ ] Primary action and page title are evident without reading instructions.
- [ ] URL represents shareable identity, search, filter, sort, page, and tab state where applicable.
- [ ] Back, refresh, direct link, and opening in a new tab preserve the intended result.
- [ ] Keyboard order, visible focus, labels, errors, dialogs, and async announcements work.
- [ ] Layout survives supported viewports and 200% zoom.
- [ ] Loading is not rendered as empty; error has a safe retry; destructive actions are deliberate.
- [ ] A cognitive walkthrough and realistic task test cover each critical journey.

See `frontend-modules/reference/components.md` and `review-checklist.md`.

### Mobile checklist

- [ ] The task works on representative iOS and Android devices.
- [ ] VoiceOver, TalkBack, and large font complete the same critical task.
- [ ] Touch targets meet 44 pt on iOS and 48 dp on Android.
- [ ] Back gesture/button, app background, restart, network loss, and session expiry are deliberate.
- [ ] Permission denial has an alternative and does not create a prompt loop.
- [ ] Offline content shows readiness, progress, cancellation, retry, last sync, and removal.
- [ ] Camera journeys have a non-camera alternative and do not announce or log raw scanned content.
- [ ] Performance claims come from release builds on representative devices.
- [ ] A cognitive walkthrough and realistic task test cover each critical journey.

See `mobile-modules/reference/components-accessibility-and-performance.md`, `device-capabilities.md`, `offline-and-storage.md`, and `review-checklist.md`.

### Staff and high-pressure operations

A staff workflow needs more than a normal happy path. Simulate: continuous queue and repeated operation; one-handed use; low light and camera denial; intermittent or absent network; low battery and storage; expired or nearly expired offline data; two devices acting on the same resource; a conflict that must not block the next person; role revocation, account switch, and wrong event.

Keep the current event/context visible. Give brief multimodal feedback without relying only on color, sound, or vibration. Background synchronization must not stop a valid local operation unless the spec explicitly requires it. Targets such as scan time, rearm time, or queue throughput are product decisions: measure a baseline and approve the target in the feature spec instead of copying a vendor claim.

### Accessibility baseline

Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) together with platform guidance: [Apple Human Interface Guidelines](https://developer.apple.com/design/), [Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps), [React Native accessibility](https://reactnative.dev/docs/accessibility).

Automated tools help find defects but do not approve a journey. Combine them with keyboard or device navigation and human task completion: axe or equivalent for web semantics; Lighthouse as a supporting signal, not the UX verdict; Android Accessibility Scanner; Xcode Accessibility Inspector; VoiceOver and TalkBack on real devices.

### Offline and permissions

For offline design, define the critical subset that must work, the data stored, its owner, age, expiry, removal, retry, and conflict behavior. Reference: [Android offline-first guidance](https://developer.android.com/topic/architecture/data-layer/offline-first).

Ask for camera, notifications, biometrics, or location only when the person chooses the action that needs it. Explain the benefit first and handle denial, restriction, unavailability, and return from system settings. Reference: [Android notification runtime permission](https://developer.android.com/develop/ui/compose/notifications/notification-permission).

### Common failures

- designing screens before agreeing on the end-to-end journey;
- copying a neighboring screen as the architecture or UX standard;
- adding tabs for features that do not exist yet;
- showing technical state instead of a decision or recovery action;
- asking all permissions on first launch;
- using color, toast, vibration, or sound as the only feedback;
- hiding a bad checkout or staff flow inside an average success rate;
- treating a generated screenshot, automated scan, or passing E2E test as user validation;
- making users prevent duplicate payment by following instructions instead of blocking it in the system;
- forcing staff to wait for synchronization after every scan;
- recording personal data in UX evidence.

### Definition of done

A UI/UX change is done when:

1. spec and flow agree;
2. navigation and critical steps were inspected before implementation;
3. representative tasks were tested and measured;
4. accessibility and interruption cases pass;
5. implementation follows the appropriate architecture skill and, with a Design Scope, `DESIGN.md`;
6. every walkthrough finding is fixed or explicitly decided;
7. the second walkthrough has no new finding;
8. evidence contains no unnecessary personal or sensitive data.

Source material in this section is summarized and paraphrased. Follow the links for the original guidance.

## Recipes by situation

| Situation | Path |
|---|---|
| New feature with screens | `specify` (Design Scope) → `plan` (page decision) → `flows` → `tasks` → `analyze` → `implement` → walkthrough of the script → `code-analyze` |
| Backend-only feature | `specify` (no Design Scope) → `plan` → `tables` if the database changes → `tasks` → `analyze` → `implement`; bar: `backend-modules` + `clean-code` |
| Improve the design of an existing project | `extract-tokens` → confirm the draft → refine or redesign → one screen at a time with the family pattern → screen scan before and after |
| Refactor a legacy module | measure the module against the architecture skill (list of divergences) → refactor spec with preserved behaviour → tests first → small steps |
| Review a PR | `code-analyze` with base, branch, spec and scripts |
| "It is slow" | `backend-modules` → `queries.md`: measure, find N+1/over-fetching, index, paginate; cache only afterwards |
| Before opening the PR | full flow walkthrough (18 points, second round, `verify-matrix` with no failure) |

## Precedence between skills

```
law, security and accessibility
  └► explicit requirement (spec)
       └► constitution, ADRs and DESIGN.md of the project
            └► the skill that owns the subject:
                 structure, boundaries, data, URL, security ─► backend / frontend / mobile-modules
                 visual intent (color, type, composition, motion) ─► visual-design
                 inside a function (names, errors, tests, new package) ─► clean-code
                      └► local convention (formatting, alias, script names)
```

- Structure never comes "from the neighbouring screen" or "the other module": the bar is the skill; existing code is measured against it.
- **Mechanical** conventions of the project (formatting, import alias, script names, UI library already installed) are reused.
- When the context calls for an exception, the reason is written — never silent.

## Working agreements the kit assumes

- **Spec first, then code.** A change of direction is a new spec or an explicit edit by the owner, not a silent drift.
- **Structure comes from the skills, not from the neighbouring module.** Existing code is measured against the skills; it is not the template.
- **Scripts list, people judge.** No script applies a change or approves a matrix cell; the agent reads, judges and asks.
- **History lives in git.** No copies or logs of drawings and diagrams; commit the generated files before editing them.
- **Configure small, related checks for commits and the full suite for pull-request CI.** The optional templates provide the extension points; each repository owns the actual commands.
- **Conventional Commits**, and no commit or PR without the owner asking.
- **Tooling in English, documents in the project language.**

## Language status

Skills, scripts and templates are in English. This README is the only bilingual file (English and Brazilian Portuguese, same content). The `roteiro-template.md` and the status notes of `tables-dbml.mjs` are still in Brazilian Portuguese (they work as they are); their translation is planned. The walkthrough matrix and reports follow `project.locale` (`en`, `pt-BR`).

## Upgrading

- **The kit**: `git pull`, then `./install.sh --template --project your-project --force --only .claude/skills,.specify/scripts/node,.specify/templates/overrides,.specify/templates/roteiro-template.md,.specify/sdd.config.schema.json`. Your `sdd.config.json`, `CLAUDE.md`, `extensions.yml` and constitution are not touched.
- **Spec-kit**: upgrade with the Specify CLI (`specify init --here --ai claude --script ps`; see the spec-kit docs). It regenerates the `speckit-*` skills and its own templates; afterwards check that `.specify/extensions.yml` still has the kit hooks and that the kit steps (Visual Identity, Design Scope) are still in the commands. For the bash variant use `--script sh` and change the prerequisites call in `speckit-flows` accordingly (the skill already documents both).

## Developing the kit

```bash
npm test
```

Runs the tests of the walkthrough scripts (against a small Next + Nest fixture and a fake API), the installer, the flowchart and table scripts, and the design skill. No dependencies to install. `node scripts/check-provenance.mjs` and `node scripts/check-integrations.mjs` verify provenance records and integration manifests.

## License and third-party notices

[MIT](LICENSE). The kit bundles third-party material, listed with its license text in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md): files generated by GitHub Spec Kit (MIT), rules and data adapted for `visual-design` and the design scan (Apache-2.0 and MIT), and the fonts of the archetype previews (SIL Open Font License 1.1). That file must stay separate: these licenses require their notices to travel with every copy, and `scripts/check-provenance.mjs` checks it against `provenance.json`.

---

# Português (pt-BR)

## Índice

1. [O que é o kit](#o-que-é-o-kit)
2. [O que o kit inclui](#o-que-o-kit-inclui)
3. [Integrações e contrato do instalador](#integrações-e-contrato-do-instalador)
4. [Como o fluxo se encaixa](#como-o-fluxo-se-encaixa)
5. [Requisitos](#requisitos)
6. [Instalação](#instalação)
   - [Kit completo](#kit-completo)
   - [Escolha de arquitetura](#escolha-de-arquitetura)
   - [Módulos de projeto](#módulos-de-projeto)
   - [Já usa o Spec Kit](#já-usa-o-spec-kit)
   - [Só skills (sem Node, sem Python)](#só-skills-sem-node-sem-python)
7. [Configuração](#configuração)
   - [`sdd.config.json`](#1-sddconfigjson-1)
   - [Constituição](#2-constituição)
   - [Diagramas de tabelas (Prisma)](#3-diagramas-de-tabelas-prisma)
   - [Módulos de qualidade do Git](#4-módulos-de-qualidade-do-git-opcional)
   - [Registros de decisão de arquitetura (ADR)](#5-registros-de-decisão-de-arquitetura-módulo-opcional-adr)
   - [Regras de arquitetura no ESLint](#6-regras-de-arquitetura-no-eslint-módulo-opcional-boundaries-nestjs--prisma)
   - [O resto](#7-o-resto)
8. [Uso: os comandos de relance](#uso-os-comandos-de-relance)
9. [Skills por bloco](#skills-por-bloco)
   - [Visão geral dos blocos](#visão-geral-dos-blocos)
   - [Bloco Fundação](#bloco-fundação--qualidade-em-qualquer-código)
   - [Bloco Fluxo de especificação (Spec Kit)](#bloco-fluxo-de-especificação--spec-kit)
   - [Bloco Backend](#bloco-backend)
   - [Bloco Frontend](#bloco-frontend)
   - [Bloco Mobile](#bloco-mobile)
   - [Bloco Design visual](#bloco-design-visual)
   - [Bloco Passagem de fluxo](#bloco-passagem-de-fluxo)
10. [Fluxo de UI e UX](#fluxo-de-ui-e-ux)
    - [O que é boa UI e UX aqui](#o-que-é-boa-ui-e-ux-aqui)
    - [Fluxo de ponta a ponta (11 passos)](#fluxo-de-ponta-a-ponta)
    - [Checklist web](#checklist-web)
    - [Checklist mobile](#checklist-mobile)
    - [Operação de equipe e alta pressão](#operação-de-equipe-e-alta-pressão)
    - [Base de acessibilidade](#base-de-acessibilidade)
    - [Offline e permissões](#offline-e-permissões)
    - [Falhas comuns](#falhas-comuns)
    - [Definição de pronto](#definição-de-pronto)
11. [Receitas por situação](#receitas-por-situação)
12. [Precedência entre skills](#precedência-entre-skills)
13. [Acordos de trabalho que o kit assume](#acordos-de-trabalho-que-o-kit-assume)
14. [Situação dos idiomas](#situação-dos-idiomas)
15. [Atualização](#atualização)
16. [Desenvolvendo o kit](#desenvolvendo-o-kit)
17. [Licença e avisos de terceiros](#licença-e-avisos-de-terceiros)

## O que é o kit

Um ambiente de **desenvolvimento guiado por especificação** que não depende de um agente específico, com integração completa para Claude, Kiro, Codex/Agents, Cursor, Copilot e Gemini. As skills portáveis têm uma única fonte canônica em inglês, em `template/common/skills`; caminhos e instruções de cada integração ficam em `template/integrations`.

Uma **skill** é uma pasta com um `SKILL.md` (o resumo que o agente lê primeiro) e, ao lado, `reference/` (o detalhe, lido só quando o assunto pede), `scripts/` (ferramentas que rodam sem dependência) e às vezes `library/` ou `templates/`. O agente carrega uma skill pela **descrição** do `SKILL.md`, ou porque um comando do fluxo manda carregar.

Tudo funciona **offline**: nenhuma skill baixa regra, fonte ou dado. Nenhuma skill tem caminho, conta ou regra do seu projeto escritos nela: os fatos do projeto ficam em `sdd.config.json`, no código, no seed e nos arquivos `.env`.

## O que o kit inclui

- **[GitHub Spec Kit](https://github.com/github/spec-kit)**, já instalado: `/speckit-specify → /speckit-plan → /speckit-tasks → /speckit-implement`.
- **Fluxogramas e roteiros de passagem** por feature (`speckit-flows`): um `fluxos.drawio` detalhado que você edita no draw.io (o mapa do processo inteiro na primeira página, depois uma página por jornada) e um roteiro de teste por jornada. Suas edições no desenho são lidas, julgadas e viram impacto em roteiros, spec e tarefas; regras que mudam na spec depois do desenho (um esclarecimento, uma revisão) são sobrepostas ao desenho e aos roteiros, a partir da base que o desenho registra.
- **Diagramas de tabelas** por feature (`speckit-tables`): um `tabelas.planejado.dbml` para colar no [dbdiagram.io](https://dbdiagram.io), só com as tabelas da spec como vão ficar (novas e alteradas), as tabelas que elas referenciam e os enums que usam, para abrir sozinho. Um verificador lista o que muda em relação ao schema atual; suas edições no dbdiagram são julgadas antes de ficar.
- **Menu de achados** depois de toda análise (`speckit-triage`): o `/speckit-analyze` termina num menu selecionável, uma pergunta por achado, explicando o que está errado e por que importa, com as opções de solução (a recomendada primeiro); as escolhidas são aplicadas aos artefatos da feature.
- **Passagens de fluxo** (`flow-walkthrough`): bateria de teste manual com correção de cada jornada — 18 pontos por tela e rota, matriz gerada do código, scans de código, API, segurança, contas e telas, capturas em cada largura de tela e uma segunda rodada antes da PR.
- **Design visual** (`visual-design`): uma direção visual decidida por produto, registrada no `DESIGN.md`, com acervo offline de arquétipos, fontes locais, anatomia de página e padrões de composição, para as telas geradas pararem de convergir na mesma paleta, tipo e layout.
- **Skills de qualidade de código**: `clean-code`, `backend-modules` (NestJS + Prisma), `frontend-modules` (React + Next.js App Router), `mobile-modules` (React Native + Expo) — as três de arquitetura nunca dependem uma da outra; cada uma usa só o `clean-code` como base — e `code-analyze` (revisa bugs e problemas de fluxo contra o `clean-code` e só as skills de arquitetura instaladas no repositório).
- **Higiene de projeto selecionável**: módulos independentes de ADR, Prettier nos arquivos em stage, mensagens Conventional Commits, portão de pre-push do próprio repositório, templates de issue/PR do GitHub, fronteiras de arquitetura e higiene do diff da PR.

Cada fato do projeto tem um dono: o que o código, o seed ou um arquivo `.env` já dizem é lido de lá, e o `sdd.config.json` guarda só o que nenhum outro arquivo guarda.

## Integrações e contrato do instalador

| Integração | Kit completo | Skills portáveis | Pasta de skills no projeto |
|---|---:|---:|---|
| Claude | sim | sim | `.claude/skills` |
| Kiro | sim | sim | `.kiro/skills` |
| Codex / Agents | sim | sim | `.agents/skills` |
| Cursor | sim | sim | `.cursor/skills` |
| Copilot | sim | sim | `.github/skills` |
| Gemini | sim | sim | `.gemini/skills` |

- A instalação completa aceita uma ou mais integrações (`--agent claude,kiro` / `-Agent claude,kiro`), instala as skills e as instruções de cada uma e registra a lista em `.specify/integration.json` e `.specify/init-options.json`. A primeira integração escolhida continua sendo o padrão de compatibilidade para ferramentas que entendem um só valor de `ai`.
- `--list-integrations` / `-ListIntegrations` mostra as capacidades.
- Códigos de saída: `0` sucesso, `2` entrada inválida ou capacidade não suportada, `3` conflito em conteúdo gerenciado, `4` divergência na verificação, `5` falha da aplicação.
- Arquivos existentes são preservados, a não ser com `--force` / `-Force`.
- Nenhum dos instaladores nativos precisa de Node.js. Na instalação completa interativa, o instalador oferece instalar o Node.js LTS mais recente quando a versão 22 ou maior não existe. Execuções automáticas usam `--install-node` / `-InstallNode` ou recusam com `--skip-node` / `-SkipNode`.

## Como o fluxo se encaixa

`/speckit-flows`, `/speckit-tables` e `/speckit-clarify` são ferramentas condicionais, não cerimônia de rotina. O comando que tem contexto sugere uma delas só quando se aplica: flows para mudança de jornada, tela ou navegação; tables para mudança de schema persistido; clarify para ambiguidade relevante. Um `fluxos.drawio` ou `tabelas.planejado.dbml` existente é atualizado quando um trabalho posterior o muda. O `/speckit-triage` é a exceção: roda sozinho depois de todo `/speckit-analyze`. A skill de design é carregada por plan, tasks e implement só quando a spec tem a seção **Design Scope**.

```text
/speckit-constitution ─► princípios + Visual Identity (uma vez; emendas depois)
/speckit-specify ─► spec.md (fluxos, comportamento preservado em refatoração, Design Scope se muda tela)
/speckit-plan ────► plan.md, modelo de dados, contratos
                    └─ se muda schema ─► /speckit-tables ─► tabelas.planejado.dbml (dbdiagram)
                    └─ se muda jornada► /speckit-flows ──► fluxos.drawio + roteiros/R##-*.md
                    └─ se Design Scope► skill de design ─► decisão de página por tela
/speckit-tasks ───► tasks.md
                    └─ se há fluxo ──► /speckit-flows ─► portões de UX + uma tarefa de passagem por roteiro
                    └─ se Design Scope► tarefas de design antes de cada tela + revisão de design
/speckit-analyze ─► relatório de achados
                    └─ automático ──► /speckit-triage ─► uma pergunta por achado, correções escolhidas aplicadas
/speckit-implement► código (telas só com tokens do DESIGN.md quando há Design Scope)
                    └─ se há arquivo de tabelas planejado e o schema mudou ─► /speckit-tables
/speckit-converge ◄─ se há artefatos ─── absorve suas edições em fluxos.drawio/tabelas.planejado.dbml
passagem R## ─────► flow-walkthrough: matrix-R##.md, scans, capturas, correções, segunda rodada ─► PR a pedido
```

## Requisitos

| Ferramenta | Para quê | Obrigatória |
|---|---|---|
| [Claude Code](https://claude.com/claude-code) ou outro agente suportado | roda as skills e os comandos do spec-kit | sim |
| Node.js **22+** | scripts de passagem, fluxo, tabelas, design, manifestos, formatação e testes; o instalador pode oferecer o LTS mais recente | para esses recursos |
| git | o histórico é a base do "o que mudou" em desenhos e diagramas | sim |
| PowerShell (Windows PowerShell 5.1, ou [PowerShell 7](https://learn.microsoft.com/powershell/scripting/install/installing-powershell) `pwsh` no macOS/Linux) | os scripts do spec-kit embutidos são a variante PowerShell | sim |
| Chrome ou Edge | scans e capturas de tela (headless, sem extensão). Outro caminho: defina `SDD_BROWSER` | para passagens e scans de design |
| [draw.io](https://www.drawio.com) (desktop, extensão do VS Code ou app.diagrams.net) | ver e editar `fluxos.drawio` | para editar fluxos |
| Prisma + [`prisma-dbml-generator`](https://www.npmjs.com/package/prisma-dbml-generator) | gera `dbml/schema.dbml`, a fonte dos diagramas de tabelas | para tabelas |
| [Specify CLI](https://github.com/github/spec-kit) | só para atualizar o spec-kit ou trocar para a variante bash | opcional |

As skills de arquitetura assumem backend **NestJS + Prisma**, frontend React/Next.js e app React Native/Expo; a passagem descobre telas e rotas para `next-app-router` e `nestjs`, e funciona com qualquer stack no modo `manual`.

## Instalação

### Kit completo

```bash
git clone https://github.com/VitorMatheusAlmeida/sdd-flow-kit.git
./sdd-flow-kit/install.sh --template --project caminho/do/projeto --agent claude,kiro --module-skills mobile --project-modules ci,husky,github-templates,adr --dry-run
./sdd-flow-kit/install.sh --template --project caminho/do/projeto --agent claude,kiro --module-skills mobile --project-modules ci,husky,github-templates,adr --install-node
```

```powershell
.\sdd-flow-kit\install.ps1 -Template -Project caminho\do\projeto -Agent claude,kiro -ModuleSkills mobile -ProjectModules ci,husky,github-templates,adr -DryRun
.\sdd-flow-kit\install.ps1 -Template -Project caminho\do\projeto -Agent claude,kiro -ModuleSkills mobile -ProjectModules ci,husky,github-templates,adr -InstallNode
```

Sem parâmetros, o instalador pergunta se você quer o kit inteiro ou só as skills. A instalação completa interativa escolhe primeiro as skills de arquitetura e depois apresenta cada item opcional do projeto separadamente. Na automação, `--module-skills` / `-ModuleSkills` escolhe `backend`, `frontend` e `mobile`, e `--project-modules` / `-ProjectModules` escolhe os arquivos de projeto. Omitir uma das opções mantém o padrão automático anterior; `none` significa nenhuma skill de arquitetura ou só os arquivos essenciais. O `clean-code` e as skills do fluxo Spec Kit continuam instalados qualquer que seja a escolha de arquitetura.

Nos seletores interativos, Cima/Baixo ou J/K movem. Enter ou Espaço marca/desmarca o item sob o cursor; marcar não fecha a tela. Vá até **Continue and confirm** e pressione Enter para seguir. `A` alterna todos, `Q` ou Esc cancela. O painel de detalhes se ajusta à largura do terminal. Cada item de arquitetura mostra Propósito, Indicado para, Arquivos incluídos e Requisitos (de `template/module-skills.md`) enquanto o cursor está sobre ele.

### Escolha de arquitetura

| Escolha | Instala | Repositório indicado |
|---|---|---|
| `backend` | `backend-modules` | API/servidor NestJS + Prisma |
| `frontend` | `frontend-modules` + `visual-design` | app web React + Next.js App Router |
| `mobile` | `mobile-modules` + `visual-design` | app React Native + Expo |
| `none` | nenhuma skill de arquitetura; o `clean-code` fica | repositórios que só precisam da base neutra e das skills do fluxo |

O `visual-design` vem com `frontend` ou `mobile` e nunca só com `backend`; o `walkthrough.designSkill` do `sdd.config.json` aponta para ele por padrão. Funciona totalmente offline: fontes, paletas, arquétipos, padrões e regras vêm dentro da skill, e nenhum script acessa a rede.

### Módulos de projeto

Os apelidos `husky` e `github-templates` escolhem os grupos completos.

| Módulo | Adiciona | Precisa depois de instalar |
|---|---|---|
| `ci` | base de workflow de pull request neutra de stack | GitHub Actions; configurar os comandos reais de typecheck, lint, unitário, E2E e build |
| `commit-message` | hook de mensagem de commit e config do Commitlint | Node.js, Husky, `@commitlint/cli` e `@commitlint/config-conventional` |
| `pre-commit` | hook de formatação dos arquivos em stage, lint-staged e Prettier | Node.js, Husky, lint-staged e Prettier; lint e testes da stack adicionados de propósito |
| `pre-push` | hook que chama o script npm `prepush` do repositório | Node.js, Husky e um `scripts.prepush` obrigatório |
| `github-issues` | formulários de issue do GitHub | um repositório GitHub; sem dependência de execução |
| `github-pr` | template de pull request do GitHub | um repositório GitHub; sem dependência de execução |
| `adr` | índice e template de ADR | Markdown e um processo de revisão do time |
| `boundaries` | exemplo de fronteiras ESLint para NestJS + Prisma | ESLint e `eslint-plugin-import`; adaptar os caminhos ao repositório |

### Já usa o Spec Kit

Copie só os acréscimos do kit e mantenha sua instalação:

```bash
./sdd-flow-kit/install.sh --template --project seu-projeto --only .claude/skills/speckit-flows,.claude/skills/speckit-tables,.claude/skills/speckit-triage,.claude/skills/flow-walkthrough,.claude/skills/clean-code,.claude/skills/backend-modules,.claude/skills/frontend-modules,.claude/skills/mobile-modules,.claude/skills/visual-design,.claude/skills/code-analyze,.specify/scripts/node,.specify/templates/overrides,.specify/templates/roteiro-template.md,.specify/sdd.config.schema.json,sdd.config.json
```

Depois acrescente os hooks de `template/.specify/extensions.yml` ao seu `.specify/extensions.yml`.

### Só skills (sem Node, sem Python)

Baixe ou clone este repositório e rode o instalador do seu sistema. No modo **só skills** ele pergunta onde instalar, quais agentes recebem a mesma seleção e quais skills de arquitetura (`backend`, `frontend`, `mobile`) se aplicam. `clean-code`, `code-analyze` e `flow-walkthrough` sempre vêm. Precisa só de PowerShell no Windows ou Bash no macOS/Linux.

```powershell
# Windows (PowerShell 5.1 ou 7)
.\install.ps1
# se scripts estiverem bloqueados: powershell -ExecutionPolicy Bypass -File .\install.ps1
```

```bash
# macOS e Linux
./install.sh
```

As skills são pastas simples (`SKILL.md` mais referências), então instalam em qualquer agente que leia o formato Agent Skills:

| Agente | Pasta do projeto | Pasta do usuário |
|---|---|---|
| `claude` | `.claude/skills` | `~/.claude/skills` |
| `kiro` | `.kiro/skills` | `$KIRO_HOME/skills`, padrão `~/.kiro/skills` |
| `codex` | `.agents/skills` | `~/.agents/skills` |
| `cursor` | `.cursor/skills` | `~/.cursor/skills` |
| `copilot` | `.github/skills` | `~/.copilot/skills` |
| `gemini` | `.gemini/skills` | `~/.gemini/skills` |
| `agents` | `.agents/skills` (pasta compartilhada; mesmo destino de `codex`) | `~/.agents/skills` |

Para pular as perguntas, use `--module-skills` / `-ModuleSkills`. A opção de nível mais baixo `--skills` / `-Skills` existe só para uma lista explícita de pacotes:

```bash
./install.sh --project ~/code/my-app --agent cursor,gemini --module-skills mobile
./install.sh --project ~/code/my-app --agent cursor,gemini --module-skills mobile --check
./install.sh --user --agent codex --module-skills none --dry-run
```

```powershell
.\install.ps1 -Project C:\code\my-app -Agent cursor,gemini -ModuleSkills mobile
.\install.ps1 -Project C:\code\my-app -Agent cursor,gemini -ModuleSkills mobile -Check
```

- `both` significa `claude` mais `kiro`; `all` significa todos os agentes acima. Agentes que compartilham pasta são instalados uma vez.
- Cada skill é instalada como unidade; uma atualização substitui a skill inteira e remove arquivos que não existem mais no kit.
- Com vários agentes, todos os destinos são gravados ou nenhum (desfaz em caso de falha).
- Uma skill que você editou localmente, ou instalada sem manifesto, é **conflito** e não é sobrescrita; `--force` / `-Force` substitui.
- `--check` / `-Check` só lê: compara o conjunto exato de arquivos e os hashes com o kit, rejeita arquivos sobrando e manifesto ausente.
- O manifesto `<skills>/.sdd-flow-kit-manifest.json` registra o commit do kit e o hash de cada arquivo. Os dois instaladores gravam e leem o mesmo formato.
- Sem `--skills`, o modo só skills instala `clean-code`, `code-analyze`, `flow-walkthrough` e as skills de arquitetura escolhidas em `--module-skills`. As skills dos comandos do Spec Kit dependem de `.specify/` e pertencem à instalação completa.
- O `clean-code` é sempre adicionado quando uma lista explícita contém uma skill de arquitetura ou o `code-analyze`.
- **Skills para todos os projetos** (opcional): `--user` / `-User` instala as skills escolhidas na sua conta de usuário em vez de num projeto. Remova depois as cópias do projeto para não ter duas versões. As skills `speckit-*` ficam sempre por projeto, porque dependem de `.specify/`.

## Configuração

### 1. `sdd.config.json`

**Só o que nenhum outro arquivo guarda.** Um fato que o código, o seed ou um `.env` já dizem é lido de lá, nunca copiado: dois lugares para o mesmo fato acabam divergindo. `node .claude/skills/flow-walkthrough/scripts/show-config.mjs` mostra o que foi resolvido e de onde veio cada valor.

Fica na raiz do projeto; seu editor valida e completa pelo `.specify/sdd.config.schema.json`. Caminhos relativos são relativos ao arquivo.

| Seção | O que preencher |
|---|---|
| `project` | `name`; `locale` — idioma de todo documento gerado (`pt-BR` e `en` já vêm prontos) |
| `git` | `baseBranch` — onde as features começam e entram |
| `frontend` | `root` (código), `pages` (pasta do router), `router`: `next-app-router` \| `manual` \| `none`. Frontend em outro repositório: caminho relativo até o checkout dele |
| `backend` | `root` e `framework`: `nestjs` \| `manual` \| `none`. Com `nestjs`, prefixo, caminho do Swagger, rotas de health e login, corpo do login, cookie de sessão e corpo de erro são **lidos do código** — escreva `backend.*` ou `auth.*` só para sobrescrever |
| ambientes | **lidos dos `.env`** do backend: `.env.test` → `test` (padrão), `.env` → `local`. A URL da API é `http://localhost:<PORT><prefixo>` e a do frontend é `FRONTEND_URL`, só do arquivo escolhido. `environments` no config só para URLs que nenhum `.env` informa |
| `accounts` | `roles` (nome → login de uma conta do seed; inclua **duas contas do mesmo papel** para testar dado alheio) e `source` (o seed). O agente lê a senha no seed e passa `--password`; `passwordEnv` ou `password` existem para outros arranjos |
| `testEmail` / `testEmailEnv` | opcional: a única caixa real que pode receber e-mail nos testes. Sem ele, os endereços do `.env` |
| `walkthrough` | `outputDir`, `testDataPrefix`, `designSkill` (padrão `visual-design`), `domainRules` (seus documentos de preço/reembolso/jurídico), `decisions` (`dbIdsInUrl`, `urlLanguage`, `sentenceCase`), `text.pluralNouns` e, opcionais, `viewports`, `minTouchTargetPx`, `notFoundText`, `selectors.toast`, `sensitiveKeys`, `personKeys`, `codeRules` |

### 2. Constituição

Rode `/speckit-constitution` e escreva os princípios do projeto. O `constitution.md` embutido é o modelo em branco do spec-kit mais a seção **Visual Identity**: em projetos frontend e mobile o comando também preenche público, tarefa principal e princípios visuais, e cria `PRODUCT.md`, `DESIGN.md` e o histórico de direções com a skill de design; projetos só de backend removem a seção. A seção também diz **quando a skill de design se aplica**: só a features cuja spec tem a seção Design Scope.

### 3. Diagramas de tabelas (Prisma)

```bash
npm i -D prisma-dbml-generator
```

```prisma
// prisma/schema.prisma
generator dbml {
  provider = "prisma-dbml-generator"
  output   = "../dbml"
}
```

Agora `npx prisma generate` grava `dbml/schema.dbml` — o `tables.source` do config. Faça commit dele: o verificador de tabelas compara o arquivo planejado de cada feature com ele.

### 4. Módulos de qualidade do Git (opcional)

Escolha só o que o repositório precisa, ou use o apelido `husky` para os três hooks:

```bash
npm i -D husky lint-staged @commitlint/cli @commitlint/config-conventional prettier
npm pkg set scripts.prepare=husky
npm run prepare
npm pkg set scripts.prepush="<comando de validação do repositório>"
```

- `commit-message` instala `.husky/commit-msg` e o Commitlint. Valida Conventional Commits sem baixar pacotes durante o commit.
- `pre-commit` instala `.husky/pre-commit`, lint-staged e Prettier. O padrão neutro só formata os arquivos de texto em stage suportados. Acrescente lint e testes da stack depois de confirmar que essas ferramentas aceitam a lista de arquivos do lint-staged.
- `pre-push` instala um hook que exige e roda `scripts.prepush`. Ele falha se o script não existir, então o repositório precisa definir explicitamente o lint, typecheck, testes relacionados ou build pretendidos.

Os hooks usam pacotes já instalados; não baixam ferramentas durante operações do Git. A validação do projeto inteiro é do CI da pull request, não dos templates neutros.

### 5. Registros de decisão de arquitetura (módulo opcional `adr`)

Use `docs/adr/0000-template.md` para decisões que o trabalho futuro precisa respeitar: dono de módulo e de dados, contratos, persistência, fronteiras de segurança, infraestrutura, compatibilidade ou responsabilidade operacional. O template exige alternativas, consequências, impacto em segurança e privacidade, migração, validação, rollback e gatilhos de revisão explícitos.

ADRs aceitos são imutáveis. Quando uma decisão muda, crie o próximo ADR numerado e marque o anterior como substituído. `docs/adr/README.md` documenta os status e o fluxo.

### 6. Regras de arquitetura no ESLint (módulo opcional `boundaries`; NestJS + Prisma)

```js
// eslint.config.mjs
import boundaries from './eslint.boundaries.mjs';
export default [...yourConfig, ...boundaries];
```

`eslint.boundaries.mjs` (precisa de `npm i -D eslint-plugin-import`) impõe o que o `backend-modules` ensina:

- só `*.repository.ts` e `adapters/**` importam o client ou service do Prisma;
- controller nunca importa repositório (`Controller → Service → Repository`);
- `import/no-cycle`: o grafo de módulos fica sem ciclo (o filho nunca importa o pai; dado alheio vem por uma porta).

Ajuste `PRISMA_SERVICE` ao seu caminho. Recomendado junto: `@typescript-eslint/no-floating-promises`, `@typescript-eslint/no-explicit-any` e `eqeqeq`.

### 7. O resto

- **`CLAUDE.md`** (ou o arquivo de instruções do seu agente): adapte — ele diz ao agente onde moram os fatos do projeto e qual é a régua de qualidade.
- **`.github/`**: templates de issue (história, bug) e de PR; defina um link para as specs em `ISSUE_TEMPLATE/config.yml` se quiser.
- **Capturas**: as capturas da passagem podem ser grandes. Faça commit das que são evidência, ou ignore as automáticas: `specs/**/captures-*/auto/` no `.gitignore`.

## Uso: os comandos de relance

| Comando | O que acontece |
|---|---|
| `/speckit-constitution` | princípios do projeto; em frontend/mobile também Visual Identity, `PRODUCT.md` e `DESIGN.md` |
| `/speckit-specify <descrição>` | cria `specs/NNN-nome/spec.md`; a spec lista seus fluxos (jornadas), o comportamento que uma refatoração deve preservar e, quando mexe em tela, o Design Scope |
| `/speckit-clarify` | até 5 perguntas pontuais; depois que os fluxos existem, o hook recomenda `/speckit-flows`, que sobrepõe as mudanças (`spec-diff`) ao desenho e aos roteiros e registra a nova base (`spec-mark`) |
| `/speckit-plan` | plano, modelo de dados, contratos, decisões de página quando há Design Scope; depois os hooks recomendam `/speckit-tables` e `/speckit-flows` |
| editar `fluxos.drawio` / `tabelas.planejado.dbml` | faça commit dos arquivos gerados antes; depois edite à vontade. O próximo `/speckit-flows` ou `/speckit-tables` (ou `/speckit-converge`) lê a diferença no git, julga cada mudança e aplica só o que é válido — mudança de intenção é perguntada, nunca presumida |
| `/speckit-tasks` | tarefas, uma tarefa de passagem por roteiro, tarefas de design quando há Design Scope |
| `/speckit-analyze` | relatório de inconsistências entre spec, plan e tasks; depois o `/speckit-triage` roda sozinho |
| `/speckit-implement` | implementação; o diagrama de tabelas é regenerado do schema real |
| `/speckit-converge` | absorve edições no desenho e no diagrama e acrescenta como tarefa o trabalho que ainda falta |
| passagem de um fluxo | peça ao agente a passagem do `R01` (`flow-walkthrough`); ele preenche `flows.json`, roda inventário, scans e capturas, corrige, faz a segunda rodada e fecha com `verify-matrix.mjs` |
| revisão | peça a revisão da branch ou da PR (`code-analyze`) |

Os scripts da passagem também rodam à mão, a partir do projeto:

```bash
node .claude/skills/flow-walkthrough/scripts/inventory.mjs --flow R01
node .claude/skills/flow-walkthrough/scripts/scan-code.mjs --flow R01 > specs/001-x/passagem/scan-code-R01.md
node .claude/skills/flow-walkthrough/scripts/show-config.mjs   # o que foi lido, e de onde
node .claude/skills/flow-walkthrough/scripts/scan-accounts.mjs --flow R01 --password <senha do seed>
node .claude/skills/flow-walkthrough/scripts/verify-matrix.mjs specs/001-x/passagem/matrix-R01.md
```

## Skills por bloco

Cada bloco abaixo segue a mesma ordem, para você comparar as skills: **o que é** (e a arquitetura, quando tem) → **o que acrescenta ao projeto** → **como ajuda no desenvolvimento** → **quando entra** → **como usar da melhor forma** (com exemplos de pedido) → **tudo o que ela carrega** (cada arquivo e o que você encontra nele).

### Visão geral dos blocos

```
                      ┌──────────────── sempre instaladas ────────────────┐
                      │  clean-code · code-analyze · flow-walkthrough     │
                      └───────────────────────────────────────────────────┘
 escolhidas na        ┌─ backend ──► backend-modules
 instalação ──────────┼─ frontend ─► frontend-modules + visual-design
 (arquitetura)        └─ mobile ───► mobile-modules   + visual-design

 kit completo ──────► speckit-* (constitution, specify, clarify, checklist, plan,
                       tables, flows, tasks, analyze, triage, implement, converge,
                       taskstoissues)
```

| Bloco | Skills | Instalação | Responde à pergunta |
|---|---|---|---|
| Fundação | `clean-code`, `code-analyze` | sempre | "esse código está bom?" / "tem bug?" |
| Fluxo de especificação | `speckit-*` | kit completo | "o que vamos construir, em que ordem?" |
| Backend | `backend-modules` | opção `backend` | "onde isso mora no servidor e quem é dono do dado?" |
| Frontend | `frontend-modules` | opção `frontend` | "onde isso mora no app web e como busca dado?" |
| Mobile | `mobile-modules` | opção `mobile` | "o mesmo para o app, mais o aparelho" |
| Design visual | `visual-design` | vem com `frontend` ou `mobile` | "como fica, e por que não igual a toda tela de IA?" |
| Passagem de fluxo | `flow-walkthrough` | sempre | "a jornada funciona de verdade antes da PR?" |

Como as skills se relacionam:

```
            clean-code  ◄── toda skill usa para o código dentro da função
               ▲
   ┌───────────┼──────────────┬──────────────────┐
backend-    frontend-      mobile-          code-analyze ── aplica clean-code + só as
modules     modules        modules                          skills de arquitetura instaladas
               │              │
               └──── visual-design ◄── carregada por plan/tasks/implement quando a spec tem Design Scope
                          │
                   flow-walkthrough ── o scan de telas mede o desvio do DESIGN.md
```

As três skills de arquitetura nunca citam umas às outras: um repositório só de backend nunca carrega regra de frontend.

### Bloco Fundação — qualidade em qualquer código

#### `clean-code`

**O que é.** A régua de qualidade neutra de tecnologia para o código **dentro** de uma unidade: nomes, funções, comentários, formatação, erros, objetos, classes, testes, dependências, padrões de projeto, refatoração e versionamento. Condensa o *Clean Code* (Robert C. Martin) e os padrões GoF em regras verificáveis com IDs estáveis (`CC-*`). Nunca decide arquitetura — armazenamento, transporte, fronteiras e plataforma são das skills de arquitetura.

**O que acrescenta ao projeto.** Nenhum arquivo no seu código: acrescenta uma **régua comum** que todo agente e toda outra skill aplicam, e um formato de revisão (`local | regra | evidência | impacto | correção mínima | validação`) que torna os comentários de revisão comparáveis e acionáveis.

**Como ajuda no desenvolvimento.**
- Nomes que revelam intenção dispensam a maioria dos comentários.
- Funções que fazem uma coisa num só nível de abstração são fáceis de testar e de mudar.
- Caminhos de falha explícitos (exceção em vez de código de erro, `null` controlado) impedem que bugs viajem calados.
- A **passada de remoção** evita que o repositório acumule pacotes, wrappers e scripts sem uso.
- A regra de dependência (plataforma e o que já está instalado primeiro) mantém o projeto pequeno e seguro.
- Refatoração segura (testes antes, passos pequenos, nunca misturada com mudança de comportamento) permite melhorar código legado sem quebrá-lo.

**Quando entra.** Ao escrever, mudar, revisar ou refatorar qualquer código, em qualquer linguagem. Todas as outras skills dependem dela.

**Como usar da melhor forma.**
- Pergunte sobre um trecho concreto: *"o `calculateTotal` faz uma coisa só?"*, *"sugira nomes para essas três variáveis"*, *"esse try/catch está escondendo uma falha?"*.
- Antes de adicionar pacote: *"precisamos de `axios` ou o `fetch` nativo resolve?"* — a skill olha primeiro a plataforma e o que está instalado.
- Para refatorar: *"escreva os testes que fixam o comportamento atual desta função e depois refatore em passos pequenos"*.
- Para padrão de projeto: *"um Strategy se justifica aqui ou um `if` basta?"* — a skill também diz quando **não** usar padrão.
- Peça os achados no formato de revisão para receber evidência e correção mínima, não opinião.

**Tudo o que ela carrega (`reference/`).**

| Arquivo | O que você encontra |
|---|---|
| `names.md` | nomes que revelam intenção, sem desinformação, pronunciáveis e buscáveis; nome de classe × de método |
| `functions.md` | funções pequenas, uma coisa, um nível de abstração, poucos argumentos, sem argumento-flag, sem efeito colateral escondido, separação comando–consulta |
| `comments.md` | quando o comentário é legítimo (intenção, alerta, jurídico) e quando o código deve falar |
| `formatting.md` | densidade e distância vertical, ordem, largura horizontal, regras do time |
| `error-handling.md` | exceção em vez de código, contexto no erro, sem retornar ou receber `null`, conversão de `null` na borda |
| `objects-and-data.md` | objeto esconde dado e expõe comportamento; estrutura de dados expõe dado; Lei de Demeter |
| `classes.md` | classes pequenas e coesas, responsabilidade única, organizar para a mudança |
| `boundaries.md` | envolver código de terceiro só para criar fronteira real; testes de aprendizado |
| `clean-tests.md` | testes F.I.R.S.T., um conceito por teste, arrange–act–assert legível, dados determinísticos |
| `complexity-and-dependencies.md` | como decidir uma camada, abstração ou pacote novo; nativo primeiro; remoção |
| `design-patterns.md` | os padrões GoF mais usados em projetos TypeScript, cada um com quando usar e quando não |
| `design-and-concurrency.md` | regras de desenho simples e armadilhas de concorrência |
| `refactoring.md` | catálogo de refatorações, rede de segurança, passos pequenos, separar refatoração de mudança de comportamento |
| `smells.md` | catálogo de code smells com a regra que cada um quebra |
| `version-control.md` | tamanho e mensagem de commit, higiene de branch, colaboração na revisão |
| `review-checklist.md` | o índice normativo de toda regra `CC-*` e como verificá-la |

#### `code-analyze`

**O que é.** Um método de revisão de código. Caça **bugs reais**, **problemas de fluxo** e **inconsistências** (código × spec, contrato × tela, regra × mensagem), faz uma passada de remoção e necessidade e mede a mudança contra o `clean-code` e **só** as skills de arquitetura instaladas no repositório.

**O que acrescenta ao projeto.** Uma revisão repetível: o mesmo processo para toda PR, achados classificados por gravidade, a declaração explícita do que bloqueia o merge e a distinção entre problema novo e pré-existente.

**Como ajuda no desenvolvimento.**
- Acha os defeitos que os testes costumam deixar passar: caminhos de erro, `await` esquecido, corrida de ler-modificar-gravar, chamada externa dentro de transação, filtro que some, total da paginação com filtro diferente, rota sem guard, tipo que mente.
- Acha problemas de fluxo: beco sem saída, passo faltando ou fora de ordem, transição de estado inválida, desfecho de decisão sem tratamento.
- Pega o desvio entre o que foi prometido (spec, fluxos, contrato) e o que foi construído.
- Mantém a PR honesta: nada de elogiar maquinário novo sem consumidor atual.

**Quando entra.** "Revisa esta PR", "analisa este módulo", "tem bug aqui?", "escreve o relatório de revisão".

**Como usar da melhor forma.**
- Dê a base e a branch, ou o número da PR, e onde estão a spec e os roteiros: *"revise a branch `feat/matricula` contra a `main`, spec em `specs/012-matricula`"*.
- Peça a saída de que precisa: relatório completo, comentários de revisão por linha ou só o que bloqueia.
- Peça que confirme rodando teste ou lendo o código da biblioteca quando uma afirmação depende do comportamento dela.

**Processo.** Tamanho e forma da mudança (código escrito × gerado) → lê arquivos inteiros e quem os chama → lê a intenção (spec, contrato, roteiros, fluxograma, issue, PR) → bugs → problemas de fluxo → inconsistências → passada de remoção e necessidade → régua das skills instaladas → confirma antes de afirmar → novo ou pré-existente → classifica e diz o que bloqueia.

**Tudo o que ela carrega.** `SKILL.md` (processo, onde os bugs se escondem, problemas de fluxo, inconsistências, classificação e formatos de saída) e `reference/checklist.md` (o checklist item a item, que cobre também o que a régua manda evitar mesmo sem bug).

### Bloco Fluxo de especificação — Spec Kit

**O que é.** Os comandos do [GitHub Spec Kit](https://github.com/github/spec-kit) mais os acréscimos do kit (`speckit-flows`, `speckit-tables`, `speckit-triage` e os passos do kit dentro dos comandos padrão). Transforma uma feature de ideia em spec, plano, tarefas e código, com os artefatos guardados em `specs/NNN-nome/`.

**O que acrescenta ao projeto.** `.specify/` (scripts, templates, constituição, hooks de extensão), `sdd.config.json` e, por feature: `spec.md`, `plan.md`, `data-model.md`, `contracts/`, `research.md`, `quickstart.md`, `tasks.md`, `checklists/` e, quando se aplicam, `fluxos.drawio`, `roteiros/R##-*.md` e `tabelas.planejado.dbml`.

**Como ajuda no desenvolvimento.**
- As decisões são escritas antes do código, então o agente para de improvisar escopo.
- A constituição torna os princípios do projeto parte de todo plano (Constitution Check).
- Fluxos e diagramas de tabelas são editáveis por você e sincronizados de volta na spec e nas tarefas.
- Analyze mais triage pegam inconsistências antes da implementação, como um menu de decisões.
- Converge mantém código e artefatos alinhados depois das mudanças.

**Quando entra.** Toda feature, refatoração ou mudança que valha uma spec.

**Cada comando, o que produz e como usar da melhor forma:**

| Comando | Produz | Use melhor assim |
|---|---|---|
| `speckit-constitution` | `.specify/memory/constitution.md`; com frontend/mobile também Visual Identity, `PRODUCT.md`, `DESIGN.md` e o histórico de design | rode uma vez no começo; mudança de princípio depois é emenda com versão e motivo |
| `speckit-specify` | `spec.md` com histórias, cenários de aceite, requisitos, critérios de sucesso, premissas; **Design Scope** quando muda tela; `checklists/requirements.md` | descreva o resultado para a pessoa, não a solução técnica; em refatoração diga o comportamento que não pode mudar |
| `speckit-clarify` | até 5 perguntas pontuais, respostas gravadas na spec | use quando escopo, segurança ou UX estão em aberto; pule quando nada relevante está ambíguo |
| `speckit-checklist` | checklist que testa a **qualidade dos requisitos** de um tema (UX, segurança, API…) | pense nele como teste unitário da spec, não do código |
| `speckit-plan` | `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, Constitution Check; decisões de página com Design Scope | leia a Constitution Check com atenção: as violações aparecem ali, baratas de corrigir |
| `speckit-tables` | `tabelas.planejado.dbml` para o dbdiagram.io, com checagem contra o schema atual | só quando o banco muda; faça commit do gerado e depois edite à vontade |
| `speckit-flows` | `fluxos.drawio` (mapa do processo + uma página por jornada) e `roteiros/R##-*.md`; decisões de divisão de telas e navegação; uma tarefa de passagem por roteiro | edite o desenho depois de commitar; a próxima execução julga suas edições e propaga as válidas |
| `speckit-tasks` | `tasks.md` em ordem de dependência, agrupado por história, com marcação de paralelismo; tarefas de design com Design Scope | confira se cada história é testável sozinha |
| `speckit-analyze` | relatório só de leitura com duplicação, ambiguidade, lacunas, conflitos com a constituição | rode sempre antes de implementar |
| `speckit-triage` | menu com uma pergunta por achado, opções com a recomendada primeiro; aplica suas escolhas | roda sozinho depois do analyze |
| `speckit-implement` | o código, tarefa por tarefa, marcando `[X]` | uma feature por vez; pare nos checkpoints de fase |
| `speckit-converge` | tarefas novas para o que ainda falta depois de edições ou desvios | depois de editar drawio/dbml, ou quando o código se afastou do plano |
| `speckit-taskstoissues` | issues do GitHub a partir das tarefas (obsoleto) | prefira não usar |

**Gatilho de design.** Quando o `spec.md` tem a seção **Design Scope** (`new-screen`, `screen-change` ou `identity-change`, as telas, a família da página e a intenção), plan, tasks e implement carregam a skill de design indicada em `walkthrough.designSkill`; sem ela, nunca carregam. Um `identity-change` é emenda da constituição e precisa da aprovação do dono.

### Bloco Backend

#### `backend-modules` (NestJS + Prisma)

**O que é — a arquitetura.** Um arranjo canônico para servidor NestJS + Prisma, para que "onde mora esse arquivo, quem é dono dessa tabela, como dois módulos gravam juntos" tenha sempre a mesma resposta.

```
src/
└── <modulo>/                      um dono por área de negócio (nome da pasta = o domínio)
    ├── <modulo>.module.ts         ligação: imports, providers, exports
    ├── <modulo>.controller.ts     fronteira HTTP: rota, validação pelo DTO, guard, Swagger
    ├── <modulo>.service.ts        regra de negócio: decide, orquestra, lança exceção
    ├── <modulo>.repository.ts     acesso a dados: o único lugar que consulta as tabelas dele
    ├── <modulo>.tokens.ts         tokens de injeção das portas que ele consome (se houver)
    ├── <modulo>.jobs.ts           fila ou agendamento (se houver)
    ├── dto/                       formatos de entrada e saída, fechados
    ├── ports/                     interfaces do dado que ele precisa de outros donos
    ├── adapters/                  implementações das portas de outros módulos que ele fornece
    ├── helpers/                   funções puras de domínio
    └── <submodulo>/               crescimento por subdomínio, com conjunto completo próprio (máx. dois níveis)

Controller ──► Service ──► Repository ──► Prisma        (nunca invertido, nunca pulado)
módulo A ──porta──► adapter do dono B                   (grafo sem ciclo; o filho nunca conhece o pai)
```

- **Conjunto flat por sufixo**, um controller, um service e um repository por pasta; nunca pastas `services/`, `controllers/`, `repositories/`.
- **Um dono por tabela**; dado de outro domínio vem por porta declarada pelo consumidor e adapter do dono.
- **Transação nunca atravessa módulo**; dois donos gravando juntos se resolve no desenho: agregado, etapas, ou consequência depois do commit (outbox quando a entrega não pode se perder).

**O que acrescenta ao projeto.** A forma de módulo acima, um vocabulário fixo de operações (`findAll`, `findOne`, `findById`, `create`, `update`, `delete` e depois nomes de propósito), convenções do schema Prisma, regras de revisão com IDs `BM-*` e — com o módulo opcional de projeto `boundaries` — regras de ESLint que impõem as camadas e o grafo sem ciclo.

**Como ajuda no desenvolvimento.**
- Você sempre sabe onde pôr um arquivo novo e onde achar um existente.
- Regras de negócio são testáveis sem HTTP nem banco.
- Mudança numa área não vaza para outras, porque a propriedade é explícita.
- Autorização por recurso e tenant, filtrada na consulta, fecha os vazamentos de dados mais comuns.
- O trabalho de desempenho segue uma escada (medir → enxugar → agrupar → paginar → indexar → cachear) em vez de palpite.
- Migrações ficam compatíveis para frente e para trás, então deploy e rollback são seguros.

**Quando entra.** Criar ou mudar rota, service, repositório, DTO, módulo ou schema; decidir pasta ou submódulo; consulta lenta, N+1, over-fetching, paginação, índice; cache, fila, tarefa agendada, limite de requisições; dados pessoais; release.

**Como usar da melhor forma.**
- *"Qual módulo é dono da tabela `enrollments` e como o `certificates` lê ela?"* — primeiro o dono, depois a porta.
- *"Preciso criar o pedido e reservar o estoque de uma vez"* — a skill desenha etapas ou um agregado em vez de uma transação cruzada.
- *"Essa listagem está lenta"* — peça para medir primeiro e seguir a escada do `queries.md`.
- *"Meça o módulo `payments` contra a skill"* — código legado é medido, gerando uma lista de divergências; nunca é usado como modelo.
- Em legado, aceite a ordem que a skill impõe: autorização, isolamento de tenant e segredos primeiro; estrutura aos poucos.

**Tudo o que ela carrega (`reference/`).**

| Arquivo | O que você encontra |
|---|---|
| `module-anatomy.md` | o conjunto flat, o que vai em cada arquivo (controller, service, repository, tokens, jobs), pastas de apoio, por que flat é melhor que pasta por camada, checklist |
| `submodules.md` | quando uma segunda responsabilidade vira submódulo nomeado, como pai e filho conversam, o limite de dois níveis |
| `table-ownership.md` | um dono por tabela, portas declaradas pelo consumidor, adapters do dono, leitura contra a seta |
| `cross-module-writes.md` | a transação como fronteira de consistência; pergunta pela porta, gravação pelo dono, consequência depois; etapas, compensação, outbox |
| `operation-vocabulary-and-order.md` | os nomes fixos de operação, nomes de propósito, a ordem dos passos dentro de um service |
| `prisma-modeling.md` | nomes (model em `PascalCase`, tabela em `snake_case`), chaves, horário em UTC, enums, relações, migrações compatíveis |
| `queries.md` | a escada de desempenho: medir, enxugar o `select`, agrupar em vez de N+1, paginar no banco com o total dos mesmos filtros, indexar |
| `cache-and-queues.md` | Redis para cache, filas e contadores: dono, chave, prazo, invalidação; jobs com payload só de ids; idempotência |
| `security.md` | guard em toda rota, autorização por sujeito/ação/recurso/tenant, DTO fechado, segredos, limites, corpo de erro |
| `personal-data.md` | inventário de campos pessoais, finalidade, retenção, exclusão ou anonimização, auditoria sem foto completa |
| `versioning-and-releases.md` | evolução compatível de contratos e eventos, depreciação, observabilidade do release |
| `review-checklist.md` | toda regra `BM-*` com o nível de verificação (estático, unitário, integração, operacional) |
| `worked-example/` | um domínio fictício (cursos, aulas, matrículas) escrito por inteiro: arquitetura, dados e segurança, operação |

### Bloco Frontend

#### `frontend-modules` (React + Next.js App Router)

**O que é — a arquitetura.** Um arranjo canônico para frontend React + Next.js (App Router) com TanStack Query, zod e react-hook-form, organizado em dois eixos tirados da taxonomia de bibliotecas do Nx: **escopo** (o recurso da API) × **tipo** (o papel do código). Não precisa de monorepo nem de ferramenta Nx.

```
src/
├── app/                          só rota e casca: lê params, renderiza uma feature
├── <escopo>/                     um por recurso da API (courses, enrollments…)
│   ├── feature-<jornada>/        as telas de um caso de uso + estado de interação + hook da tela
│   ├── data-access/              chamadas à API, fábrica de chaves, hooks de leitura e mutação, schemas
│   ├── ui/                       componentes de apresentação: props entram, eventos saem, nunca buscam
│   └── util/                     funções puras: formatação, rótulos, cálculos de exibição
└── shared/
    ├── data-access/              o transporte único + o cliente gerado do OpenAPI
    ├── ui/                       design system neutro
    └── util/

feature ─► ui, data-access, util      (nunca outra feature)
ui ─────► ui, util
data-access ─► próprio escopo + shared, util
```

**O que acrescenta ao projeto.** A forma de pastas, fronteiras de import impostas pelo lint em `error` (`eslint-plugin-boundaries` ou `@nx/enforce-module-boundaries`), um contrato gerado do OpenAPI do backend, um transporte único que filtra os erros da API uma vez, as regras de Server/Client Component, de estado na URL e de segurança no navegador, e as regras de revisão `FM-*`.

**Como ajuda no desenvolvimento.**
- "Onde isso mora?" tem uma resposta: o caminho é o escopo mais o tipo.
- Jornadas nunca costuram umas às outras, então mudar uma tela não quebra outra.
- Uma chave de cache por recurso, com um dono, acaba com bug de dado velho depois de mutação.
- O back continua sendo a autoridade da regra; a tela só mostra e valida formato, então o frontend não vira o ponto fraco.
- Contrato gerado do OpenAPI pega mudança do backend na compilação.
- Padrões de segurança (cookie httpOnly, nenhum segredo em `NEXT_PUBLIC_*`, redirecionamento validado, CSP) já vêm na forma.

**Quando entra.** Criar ou mudar página, rota, jornada, componente, hook, chamada de API, chave de query, formulário, schema zod, estado de filtro, pasta ou regra de import; decidir Server ou Client Component; o que vai na URL; como combinar dado de dois recursos; erros, carregamento e segurança.

**Como usar da melhor forma.**
- *"Crie a jornada de matrícula"* — vira `enrollments/feature-enrollment/` com seu `data-access`.
- *"Esse filtro vai na URL?"* — identidade no caminho, estado compartilhável na query; nunca dado sensível nem lista de ids.
- *"Preciso do nome do curso em cada linha de matrícula"* — a ordem da skill: vem pronto da API antes de qualquer junção no cliente.
- *"Meça a tela de pedidos contra a skill"* — gera lista de divergências; a tela existente nunca é o modelo.
- Não crie `ui/` ou `util/` antes de ter conteúdo; não ponha `memo` sem o Profiler mostrar a dor.

**Tudo o que ela carrega (`reference/`).**

| Arquivo | O que você encontra |
|---|---|
| `module-anatomy.md` | a árvore escopo × tipo, o que cada pasta guarda, escopos de área para telas que só compõem, nomes |
| `boundaries.md` | as regras de tipo e de escopo, como configurar o lint em `error`, disparar cada regra contra uma violação antes de adotá-la |
| `contract.md` | manter front e back em sincronia entre repositórios: geração pelo OpenAPI, diff, janela de compatibilidade |
| `data-and-state.md` | um dono por tipo de estado: servidor (TanStack Query com fábrica de chaves), URL, formulário (react-hook-form + zod), interação (hook da tela) |
| `urls-and-routes.md` | os dois papéis da URL, arquivos de rota como cascas, o que nunca vai na URL |
| `components.md` | um componente, uma coisa; estilo por variantes `cva` e tokens do tema; composição sem `className` de aparência |
| `errors-and-feedback.md` | o back é dono das mensagens de recusa, filtradas uma vez no transporte; carregando, vazio, erro com nova tentativa; retorno junto da ação |
| `security.md` | tokens, segredos, módulos só de servidor, escape, `href` e redirecionamentos, CSP e headers |
| `privacy-and-browser-storage.md` | inventário de dados pessoais, o que pode ficar em storage e telemetria, consentimento, retenção |
| `testing-and-release.md` | o teste mais barato que prova cada regra: unitário, componente, integração, E2E; checagens de release |
| `versioning-and-releases.md` | gerar e comparar clientes da API, janelas de depreciação |
| `review-checklist.md` | toda regra `FM-*` com o nível de verificação |
| `worked-example.md` | um domínio fictício (cursos, aulas, matrículas) escrito por inteiro nessa forma |

### Bloco Mobile

#### `mobile-modules` (React Native + Expo)

**O que é — a arquitetura.** O mesmo arranjo escopo × tipo do frontend, para um app iOS e Android feito com React Native, Expo (development builds), Expo Router, TanStack Query, react-hook-form + zod e módulos oficiais do Expo, mais um tipo extra para o aparelho: `platform`.

```
src/
├── app/                              só arquivos de rota e casca (Expo Router)
├── <escopo>/                         um por recurso da API
│   ├── feature-<jornada>/
│   ├── data-access/                  chamadas, chaves, hooks, persistência local daquele recurso
│   ├── ui/
│   └── util/
├── <area>/feature-<jornada>/         escopo de área: telas que só compõem (ex.: sair da conta)
└── shared/
    ├── data-access/api/              o cliente HTTP único, filtro de erros e sessão
    ├── platform/<capacidade>/        driver sem domínio por recurso do aparelho (câmera, push, armazenamento…)
    ├── ui/
    └── util/

feature ─► ui, data-access, util, platform     (nunca outra feature)
platform não conhece domínio; o data-access dá ao recurso o significado de negócio
```

**O que acrescenta ao projeto.** A forma de pastas com drivers `platform`, fronteiras no lint, tipos gerados do OpenAPI, regras de navegação e deep links (Universal/App Links verificados, uma lista de permitidos), o modelo de offline e armazenamento, o modelo de segurança de cliente público (áreas do OWASP MASVS), regras de release para lojas e OTA, e as regras de revisão `MM-*`.

**Como ajuda no desenvolvimento.**
- APIs do aparelho atrás de drivers deixam as features testáveis e substituíveis por sistema.
- Offline deixa de ser acidental: é decisão de produto com lista explícita, validade e apagamento ao sair.
- Tokens nunca ficam onde o JavaScript os persiste; o login usa PKCE no navegador do sistema.
- Permissões pedidas no contexto, com a negação como estado da jornada, evitam laço de pedidos e rejeição na loja.
- Acessibilidade (VoiceOver, TalkBack, fonte ampliada, alvos de 44 pt / 48 dp) e desempenho medido em build de release fazem parte do pronto.
- Mudança nativa vai pelas lojas; OTA só para JavaScript e assets compatíveis.

**Quando entra.** Criar ou mudar tela, rota, jornada, hook, chamada de API, formulário, navegação ou deep link; permissões, câmera, push, armazenamento seguro, banco local, arquivos, biometria, conectividade; offline; releases.

**Como usar da melhor forma.**
- Decida as perguntas de produto na spec antes: *o que fica offline, para quem, por quanto tempo; quais permissões; por quanto tempo versões antigas são suportadas*.
- *"Adicione leitura de QR no check-in"* — a skill põe a câmera atrás de `shared/platform/camera`, trata o valor lido como entrada hostil e dá uma alternativa sem câmera.
- *"Abrir o curso a partir de uma notificação"* — uma lista de permitidos para links, pushes e códigos lidos; a API reautoriza depois de abrir.
- Peça prova em aparelho real, em build de release, para câmera, push, links, biometria e armazenamento.

**Tudo o que ela carrega (`reference/`).**

| Arquivo | O que você encontra |
|---|---|
| `module-anatomy.md` | a árvore, escopos e escopos de área, o que cada tipo guarda, o tipo `platform` |
| `boundaries.md` | regras de import por tipo e escopo impostas pelo lint, provadas contra uma violação |
| `contract.md` | a API como autoridade; tipos gerados do OpenAPI; só a camada de dados os importa |
| `data-and-state.md` | TanStack Query com fábrica de chaves, mutações que invalidam as chaves do dono, hooks de tela, formulários, renovação de sessão única |
| `navigation-and-deep-links.md` | arquivos de rota como cascas, identidade no caminho, parâmetros validados por schema, Universal Links e App Links, lista de permitidos |
| `offline-and-storage.md` | offline como decisão de produto; o que é guardado, namespace por conta, validade vinda da API, apagar ao sair, sincronização transacional |
| `device-capabilities.md` | drivers de câmera, notificações, conectividade, armazenamento seguro, SQLite, arquivos, biometria; permissão no contexto |
| `components-accessibility-and-performance.md` | um componente uma coisa, acessibilidade em todo controle, desempenho medido em build de release |
| `errors-and-feedback.md` | mensagens da API filtradas uma vez; carregando, vazio, erro com nova tentativa e offline em toda leitura; envio duplo bloqueado |
| `security.md` | ameaças de cliente público por ativo e área do MASVS: tokens, PKCE, logs, capturas de tela, links |
| `privacy.md` | inventário de dados e SDKs, declarações das lojas, consentimento, retenção, exclusão |
| `testing-and-release.md` | níveis de teste, prova em aparelho real, releases de loja e OTA |
| `versioning-and-releases.md` | clientes instalados vivem meses: APIs compatíveis, versão mínima suportada |
| `review-checklist.md` | toda regra `MM-*` com o nível de verificação |
| `worked-example.md` | um domínio fictício (cursos, aulas, matrículas) escrito por inteiro para o app |

### Bloco Design visual

#### `visual-design`

**O que é — a arquitetura.** Um **processo de decisão** de design, não uma biblioteca de componentes. Interfaces geradas repetem paleta, tipo e composição porque nada no projeto registra uma decisão visual, então toda sessão começa dos padrões do modelo. A skill ataca a causa: decide a identidade uma vez, registra onde o código e os agentes leem, constrói a partir dela e vigia o desvio.

```
                   ┌──────────── onde a decisão mora ─────────────────┐
constitution.md ─► │ Visual Identity: público, tarefa principal,       │  princípios + motivos
                   │ princípios visuais, quando a skill se aplica      │
PRODUCT.md ──────► │ posicionamento, tom, referência concreta, provas  │  palavras
DESIGN.md ───────► │ tokens (cor, tipo, espaço, raio, profundidade,    │  valores normativos
                   │ movimento), componentes, Direção, lacunas         │
design-history ──► │ toda direção aprovada e descartada                │  memória
                   └───────────────────────────────────────────────────┘
Design Scope da spec ─► plan (decisão de página) ─► tasks ─► implement (só tokens) ─► scan
```

**O fluxo da skill.**

```
1. Entrar ─────► o que já é verdade? existe DESIGN.md → reusa
                 código legado sem DESIGN.md → extract-tokens gera rascunho, você confirma
2. Direção ────► brief + exploração do domínio → roll-direction sorteia candidatas
                 → pelo menos 2 direções decididas num eixo nomeado + "o usual" → você aprova uma
3. Contrato ───► constituição (Visual Identity) + PRODUCT.md + DESIGN.md
                 → render-specimen (aprovar pelo olho) → validate-design-md
4. Construir ──► cada página decidida por page-anatomy + padrão da família; só tokens do DESIGN.md
5. Revisar ────► crítica de design primeiro, depois o scan de telas da passagem
6. Aprender ───► cada correção vira regra de classe com o motivo
```

**O que acrescenta ao projeto.** `DESIGN.md`, `PRODUCT.md`, a seção Visual Identity da constituição, `.specify/memory/design-history.json`, arquivos de fonte locais com licença quando o par tipográfico vem no kit, e as decisões de página registradas no `plan.md`.

**Como ajuda no desenvolvimento.**
- Cada produto ganha paleta, tipo e movimento próprios em vez dos padrões para onde toda interface gerada converge.
- Valores visuais têm uma fonte só; componente nunca inventa cor ou tamanho.
- Telas novas seguem a receita da família da página (eventos, institucional, ERP, financeiro, kanban), então nada fica no padrão do modelo: moldura, seções, anatomia do item, movimento.
- A ousadia de 1 (sóbrio, institucional) a 5 (marketplace com banners, carrosséis e animação coreografada) é escolhida com critérios observáveis, não adjetivos.
- Acessibilidade (WCAG 2.2 AA) é portão obrigatório; o scan mede contraste, foco, medida de linha e desvio automaticamente.
- Correções viram regras, então o mesmo erro não volta na próxima sessão.

**Quando entra.** Automaticamente quando a spec tem **Design Scope**; também quando você pede algo visual: *"está genérico"*, *"deixa a landing mais ousada"*, *"escolhe a paleta"*, *"revisa esta tela contra a nossa identidade"*, *"extrai os tokens deste código legado"*.

**Como usar da melhor forma.**
- **Projeto novo:** deixe o `/speckit-constitution` criar o contrato; aprove a direção olhando o specimen, não uma lista de hex.
- **Projeto existente:** documente primeiro o que existe (rascunho do `DESIGN.md`), depois decida **refinar** (unificar valores quase iguais, corrigir contraste) ou **redesenhar** (nova direção). Comece pela tela mais usada.
- Diga a família da página: *"melhore a listagem de pedidos usando o padrão de ERP"*, *"construa a página do festival com o padrão de eventos no nível 5"*.
- "Muda essa tela" é decisão de página dentro da identidade; "muda as cores / mais ousado" é emenda da identidade e precisa da sua aprovação.
- Diga o porquê ao corrigir ("sem sombra aqui, os cards são dado, não objeto") — o passo Aprender transforma isso em regra.

**Nunca dispensado.** WCAG 2.2 AA; nenhum valor visual fora do `DESIGN.md`; nada baixado (fontes locais, OFL); "o usual" aparece para comparação, nunca como recomendação.

**Tudo o que ela carrega — `reference/`.**

| Arquivo | O que você encontra |
|---|---|
| `direction.md` | o brief, a exploração do domínio, o sorteio com semente, a proposta em seis blocos (tese, mundo próprio, história, primeira dobra, forma, acabamento), o teste de autossemelhança, aprovação e histórico |
| `boldness-scale.md` | níveis 1 a 5, cada um com quatro sinais observáveis; densidade como eixo próprio |
| `design-contract.md` | o que vai na constituição, no `PRODUCT.md` e no `DESIGN.md`; projeto novo × legado; regras de extração |
| `design-md-spec.md` | o formato do `DESIGN.md` (formato aberto mais o perfil do kit) e cada regra do validador |
| `page-anatomy.md` | tudo que compõe uma página, na ordem de decisão: propósito e registro, esqueleto, navegação, primeira tela, vocabulário de seções, anatomia de componentes, superfície, movimento, interação e estados, responsivo, como registrar uma decisão de página |
| `color.md` | estratégia de paleta, papéis, contraste, modo escuro, cores de estado |
| `typography.md` | par tipográfico, escala, medida, pesos, números |
| `layout-and-space.md` | grid, ritmo, escala de espaçamento, densidade, alinhamento |
| `motion.md` | movimento por papel, durações, curvas, movimento reduzido, o que nunca se move |
| `imagery.md` | fotografia, ilustração, ícones, proporções, direção de arte |
| `ux-writing-and-states.md` | texto de interface, estados vazio/carregando/erro, conteúdo ausente e ações sem backend |
| `mobile.md` | regras visuais específicas de app |
| `anti-patterns.md` | os agrupamentos datados onde o design gerado converge, como sinais |
| `review-checklist.md` | revisão de design com crítica primeiro, depois como escanear uma página (inclusive estática) |
| `learn.md` | como uma correção vira regra de classe e onde fica registrada |
| `provenance.md` | de onde veio cada regra adaptada e como os conflitos foram resolvidos |

**Tudo o que ela carrega — `library/`.**

| Item | O que você encontra |
|---|---|
| `catalog.md` / `catalog.json` | oito arquétipos do próprio kit, do nível 1 ao 5, em quatro modos de superfície, cada um com `DESIGN.md`, `preview.html` offline, fontes locais e quando usar ou evitar |
| `patterns/README.md` | como usar uma receita de composição e o formato comum (propósito, moldura, sequência, primeira tela, anatomia, mapa de movimento, responsivo, variações, armadilhas) |
| `patterns/events.md` | páginas de descoberta, listagem e evento/festival: seções, card de evento, cards de cidade, promoções, line-up, movimento por nível de ousadia |
| `patterns/institutional.md` | aberturas por serviço, por história e de capa; acesso rápido, números-chave, notícias e agenda, painéis de dados |
| `patterns/erp.md` | listagem, página de registro, painel de trabalho, anatomia da tabela, altura de linha por densidade, filtros e ações em lote |
| `patterns/finance.md` | app de dinheiro (saldo, movimentações, ações rápidas) × site de produto financeiro (páginas longas de persuasão, simuladores, segurança) |
| `patterns/kanban.md` | quadro, colunas, anatomia do card, visão em tabela, detalhe do card, movimento do arraste com alternativa por teclado |
| `palettes.json`, `type-pairs.json` | pontos de partida licenciados com contraste medido; nunca copiados literalmente |
| `font-licenses.json` | licença de cada família |
| `clusters.json` | agrupamentos datados de traços de design gerado |
| `text-tells.pt-BR.json` | marcas de texto gerado em português do Brasil |

**Tudo o que ela carrega — `scripts/`** (Node 22+, sem dependências) **e `templates/`.**

| Item | O que faz |
|---|---|
| `extract-tokens.mjs` | lê um código existente e escreve um rascunho de `DESIGN.md` |
| `roll-direction.mjs` | candidatas reprodutíveis com semente, divergindo num eixo nomeado e pulando a última direção aprovada; diz quais fontes o kit traz |
| `render-specimen.mjs` | specimen HTML offline de um `DESIGN.md` (tipo, cor, componentes nos seus estados) |
| `validate-design-md.mjs` | formato, perfil do kit, contraste e o portão de propósito dos agrupamentos catalogados |
| `templates/DESIGN.md`, `templates/PRODUCT.md` | contratos em branco para preencher |

### Bloco Passagem de fluxo

#### `flow-walkthrough`

**O que é.** Uma bateria de teste manual **com correção** para cada jornada, feita antes da PR: percorrer toda tela e rota do fluxo, achar defeitos e ausências, corrigir na hora, repetir até uma rodada não achar nada novo e só então pedir a PR. Os scripts dão cobertura total e matéria-prima; pessoas (e o agente) julgam.

**O que acrescenta ao projeto.** Por fluxo, em `specs/<feature>/<walkthrough.outputDir>/`: a matriz `matrix-R##.md` (telas e rotas × os 18 pontos), relatórios dos scans, capturas em cada largura e a checagem de fechamento. Lê o projeto do `sdd.config.json`, do código, do seed e dos `.env`.

**Como ajuda no desenvolvimento.**
- Defeitos são achados e corrigidos antes da revisão, não pelo usuário em produção.
- Ausências (sem editar, sem cancelar, sem caminho de volta) são pegas, não só o que quebra.
- Segurança e privacidade são testadas com duas contas do mesmo papel, não presumidas.
- Capturas são olhadas uma a uma no celular e no desktop largo; "não quebrou" não é "está bom".
- O scan de design mede contraste, foco, mídia em movimento, medida de linha e desvio do `DESIGN.md`.
- A segunda rodada prova que as correções não criaram problemas novos.

**Quando entra.** "Faz a passagem do R01", "o fluxo está completo?", "falta algo neste fluxo?", "posso abrir a PR?". O `/speckit-tasks` cria uma tarefa de passagem por roteiro.

**Como usar da melhor forma.**
- Deixe o `sdd.config.json` completo (frontend, backend, contas com duas do mesmo papel, larguras) e os dois apps rodando.
- Não aceite "verificado pelo código" ou "medido e passou": a regra exige o caminho feito na tela e a captura olhada.
- Exija a segunda rodada e o `verify-matrix` de fechamento sem falha.
- Fora de escopo só por decisão sua, registrada na matriz.

**Os 18 pontos.**

| # | Ponto |
|---|---|
| 1 | Caminho feliz e estresse rodados de verdade |
| 2 | Cruzamento: toda tela e rota listada e percorrida |
| 3 | Segunda rodada até não haver achado novo |
| 4 | Ausências: criar, ler, editar, excluir, cancelar, desfazer, voltar, sair |
| 5 | Caminho até a página sem digitar a URL |
| 6 | Aviso flutuante só quando precisa; retorno junto da ação |
| 7 | Texto curto, ortografia, caixa de frase, plurais |
| 8 | Formatos do idioma: moeda, datas, números |
| 9 | Estados: vazio, carregando, erro com nova tentativa, sem permissão, sessão expirada, rede caída, clique duplo, duas abas |
| 10 | Erros claros do catálogo; falha de carga nunca vira lista vazia |
| 11 | Celular: sem rolagem horizontal, alvos de toque, nada coberto — por captura revisada |
| 12 | Desktop largo: hierarquia, alinhamento — por captura revisada |
| 13 | Acessibilidade: rótulos, nome em botão só de ícone, foco, sem interativo dentro de interativo |
| 14 | Segurança e dados: dado alheio bloqueado (duas contas), limites, `no-store`, redirecionamentos, headers |
| 15 | Regra no servidor, com teste |
| 16 | URLs limpas, sem dado pessoal, ids conforme a decisão do projeto |
| 17 | Resolver na passagem, não só registrar |
| 18 | Antes da PR: documentos em dia, telas mostradas, PR só a pedido |

**Protocolo (portões em ordem).** Configuração → inventário (matriz a partir do código) → leitura do código → roteiro na tela → ausências → scans → capturas olhadas + skill de design → correções com teste → segunda rodada → fechamento com `verify-matrix` → PR só a pedido do dono.

**Tudo o que ela carrega.**

| Parte | O que você encontra |
|---|---|
| `reference/points.md` | os 18 pontos em detalhe, incluindo a lista completa de segurança e dados |
| `reference/protocol.md` | os portões, o que fecha cada um, o que não conta como evidência |
| `reference/files.md` | os arquivos que uma passagem produz e onde |
| `reference/script-layer.md` | o que os scripts acrescentam e por que nunca substituem o julgamento |
| `inventory.mjs` | cria ou atualiza a matriz a partir do código (telas e rotas do fluxo) |
| `verify-matrix.mjs` | confere a matriz antes do fechamento |
| `show-config.mjs` | mostra cada configuração resolvida e de onde veio |
| `scan-code.mjs` | scan estático das telas e componentes do fluxo, mais as regras do projeto em `walkthrough.codeRules`; lista o que precisa ser olhado |
| `scan-api.mjs` | chama as rotas do fluxo (públicas ou com token) e procura dado que não pode sair da API: ids de pessoas, e-mails, documentos, segredos, campos internos |
| `scan-security.mjs` | rotas de senha ou arquivo sem limite de tentativas, parâmetros de id sem validação, headers da API e das telas com e sem sessão, rota de documentação |
| `scan-accounts.mjs` | toda chamada do cenário × toda conta de teste, com a resposta inteira, para ler acesso a dado alheio e mensagens de recusa |
| `scan-screens.mjs` | abre cada tela em headless em cada largura: layout, alvos de toque, acessibilidade, contraste, medida de linha, desvio de design em relação ao `DESIGN.md`; também sites estáticos via `file://` |
| `capture.mjs`, `screen-probe.js`, `serve-probe.mjs` | capturas em largura exata sem extensão; a sonda dentro da página; um servidor local para a sonda |
| `scripts/lib/` | navegador headless sem dependência (CDP), leitura de NestJS, carregamento de cenários, matriz, regras de texto e de design |

## Fluxo de UI e UX

Como usar o kit para desenhar jornadas web e mobile que as pessoas encontram, entendem, completam e das quais se recuperam quando algo dá errado. O kit não escolhe o comportamento do produto por você. Ele fornece um processo repetível, fronteiras técnicas, requisitos de acessibilidade e portões de evidência. Decisões de produto ficam na spec da feature.

### O que é boa UI e UX aqui

Uma jornada só está pronta quando:

- uma pessoa representativa encontra o ponto de entrada;
- cada tela tem um propósito claro e uma próxima ação visível;
- voltar, cancelar, tentar de novo, interrupção e retorno se comportam de propósito;
- os estados carregando, vazio, erro, offline, sem autorização e versão não suportada têm saída segura;
- a tarefa crítica funciona com teclado ou tecnologia assistiva do aparelho;
- existem medições por tarefa, e não só uma média do produto inteiro;
- uma segunda passagem não encontra defeito novo.

Uma lista de telas, rotas ou componentes não é uma jornada. Uma jornada começa com um gatilho da pessoa e termina num resultado observável.

### Fluxo de ponta a ponta

**1. Especifique o resultado para a pessoa.** Rode `/speckit-specify`. Para cada história registre: ator e objetivo; gatilho e resultado final observável; cenários de aceite; fronteira de acesso e privacidade; casos de vazio, erro, offline, interrupção e recuperação; resultado mensurável. Quando telas são criadas ou alteradas, a spec também registra o **Design Scope**. Não prescreva layout, componentes de framework, campos de banco nem detalhes de implementação na spec.

**2. Planeje contratos e restrições de plataforma.** Rode `/speckit-plan`. Decida: qual API é dona de cada regra e decisão de autorização; qual estado vai na URL, no cache do servidor, no armazenamento do aparelho ou no estado de interação; aparelhos, larguras de tela e tecnologias assistivas suportados; se existe comportamento offline e exatamente o que ele guarda; de quais permissões e recursos do aparelho a jornada precisa; expectativas de compatibilidade, liberação gradual e rollback. Use `frontend-modules` para React + Next.js e `mobile-modules` para React Native + Expo. Elas definem fronteiras de engenharia, não os rótulos de navegação nem o comportamento de negócio do produto.

**3. Desenhe a jornada inteira.** Rode `/speckit-flows` depois do plano. O `fluxos.drawio` é a fonte detalhada da jornada e `roteiros/R##-*.md` é o resumo executável. O desenho precisa ter:

- toda tela e a informação que ela apresenta;
- todo campo, opção e botão visível;
- ações da pessoa e do sistema;
- decisões com todas as saídas rotuladas;
- mensagens de erro seguras, exatas ou propostas;
- efeitos externos como e-mail, provedor de pagamento ou outro papel;
- retorno, nova tentativa, cancelamento e passagem para outra jornada;
- alternativas de acessibilidade e offline quando se aplicam.

Mantenha a mecânica técnica fora do texto da tela, a não ser que ela mude a decisão da pessoa. Cursor, chave de idempotência, chave de cache, transação ou identificador opaco ficam no contrato e na evidência, não na interface principal.

**4. Inspecione a aprendizagem antes de implementar.** Faça um percurso cognitivo (cognitive walkthrough) com produto, design, engenharia, suporte e operação quando fizer sentido. Em cada passo pergunte:

1. Quem usa pela primeira vez tem o objetivo certo aqui?
2. Consegue achar a ação correta?
3. Vai entender o que essa ação faz?
4. Depois de agir, percebe se houve progresso ou sucesso?

Registre o problema no passo em que ele acontece. Não resolva problema de navegação com texto explicativo se a própria ação pode ficar óbvia. Referência: [Nielsen Norman Group, cognitive walkthroughs](https://www.nngroup.com/articles/cognitive-walkthroughs/).

**5. Teste rótulos e hierarquia de navegação.** Quando uma feature cria ou muda a navegação principal, faça um teste de árvore (tree testing) antes de fixar abas, menus ou categorias. Dê ao participante um objetivo sem nomear o destino, por exemplo: "Você precisa do ingresso do evento de hoje à noite. Onde iria?" Registre primeiro destino, destino final, sucesso sem ajuda, idas e voltas, e abandono com o rótulo que o causou. Não crie destino vazio para feature futura. Não misture operação de equipe com a navegação do participante, a não ser que usuários e regras de acesso provem esse arranjo. Referência: [Nielsen Norman Group, tree testing](https://www.nngroup.com/articles/tree-testing/).

**6. Prototipe só o que precisa aprender.** Use Figma, draw.io ou um protótipo interativo leve. Prototipe a decisão e a transição, não cada pixel. Prototipe quando precisar saber se as pessoas acham um ponto de entrada; se um rótulo ou agrupamento é entendido; se um formulário tem decisões desnecessárias; se status e recuperação estão claros; se a equipe consegue repetir uma tarefa sob pressão. O fluxo no draw.io continua sendo a fonte da jornada combinada. Protótipo é material de teste, não uma segunda fonte de requisitos.

**7. Teste tarefas realistas.** Observe pessoas representativas completando uma tarefa sem instrução passo a passo. Use um formulário curto ou planilha com:

| Campo | O que registrar |
|---|---|
| tarefa | o resultado pedido, sem nome de botão |
| perfil | visitante, cliente, operador, equipe, administrador |
| aparelho e largura | aparelho/navegador real e ajustes relevantes |
| conclusão | concluiu sem ajuda, com ajuda, ou não concluiu |
| primeiro destino | certo ou errado |
| tempo | total, e p95 quando a amostra permite |
| erros | quantidade e passo |
| recuperação | se recuperou sem ajuda ou não |
| interrupção | segundo plano, recarregar, rede perdida, sessão expirada ou reinício |
| acessibilidade | resultado com teclado/leitor de tela/fonte ampliada |
| achado | evidência observável, impacto, menor correção, teste de regressão |

Não registre nome real, e-mail, pagamento, ingresso, QR code, credencial ou outro dado pessoal desnecessário do participante. Usabilidade exige observar usuários representativos fazendo tarefas realistas: [Nielsen Norman Group, Usability 101](https://www.nngroup.com/articles/usability-101-introduction-to-usability/).

**8. Transforme achados em tarefas.** Rode `/speckit-tasks` e depois `/speckit-flows` para garantir uma tarefa de passagem por roteiro. Uma tarefa útil diz a jornada ou regra que prova; o arquivo ou artefato exato; casos de caminho feliz, estresse, acesso e ausência; o resultado esperado visível para a pessoa; o teste ou evidência exigidos. Não crie tarefa como "melhorar UX". Quebre em trabalho observável, como manter os filtros ao voltar, anunciar um resultado assíncrono ou rearmar o leitor depois de uma leitura válida.

**9. Decida a identidade visual antes de construir telas.** A jornada decide o que a tela precisa fazer; a identidade visual decide como ela parece e soa, uma vez para o produto inteiro. Com a skill de design (instalada com `frontend` e `mobile`):

1. **Constituição** — o `/speckit-constitution` registra público, tarefa principal e princípios visuais em Visual Identity.
2. **Direção** — a skill apresenta pelo menos duas direções decididas, divergindo num eixo nomeado, mais "o usual" para contraste; você aprova uma, registrada com a semente e os padrões que ela rejeita.
3. **`DESIGN.md`** — tokens, componentes e Direção da escolha aprovada, validados pelo `validate-design-md.mjs`; o `PRODUCT.md` guarda posicionamento, tom e as evidências que o produto pode mostrar.
4. **Decisão de página** — para cada tela de uma spec com Design Scope, o `page-anatomy.md` e o padrão da família (eventos, institucional, ERP, financeiro, kanban) decidem moldura, seções, anatomia do item e movimento.
5. **Construção** — as telas usam só os tokens; valor novo é decisão no `DESIGN.md`, não num componente.
6. **Scan de design na passagem** — o `scan-screens` compara cada tela com o `DESIGN.md` e com os agrupamentos recorrentes de interface gerada (passo 11).

**10. Implemente com a skill de arquitetura.** Na web: comece com Server Components e mantenha os arquivos de rota como cascas; ponha a jornada em `feature-*`, apresentação em `ui`, dono da API/cache em `data-access` e lógica pura em `util`; filtros compartilháveis na URL e estado sensível/transitório fora dela; preserve teclado, foco, rótulos, zoom e anúncios de status. No mobile: arquivos de rota como cascas e jornadas em `feature-*`; APIs do aparelho atrás de drivers `shared/platform` sem domínio; permissões pedidas no contexto da ação; builds de desenvolvimento/release para evidência nativa; comportamento offline desenhado explicitamente, sem nunca guardar estado privado do servidor por acidente.

**11. Passe, corrija e repita.** Use o `flow-walkthrough` em todo R##. Ele verifica função, acesso, comportamento visual, ausências, API, segurança, contas e estados do aparelho. O scan de telas também mede contraste, foco, mídia em movimento e desvio do `DESIGN.md`; só critérios WCAG AA e o piso explícito do kit bloqueiam, achados de estilo são corrigidos ou dispensados com motivo no `DESIGN.md`. A primeira rodada não é aprovação. Corrija todo achado ou registre uma decisão de produto explícita, acrescente teste de regressão quando for mecânico e faça uma segunda rodada até não aparecer achado novo.

### Checklist web

- [ ] Ação principal e título da página são evidentes sem ler instruções.
- [ ] A URL representa identidade, busca, filtro, ordenação, página e aba compartilháveis quando se aplica.
- [ ] Voltar, recarregar, link direto e abrir em nova aba preservam o resultado pretendido.
- [ ] Ordem do teclado, foco visível, rótulos, erros, diálogos e anúncios assíncronos funcionam.
- [ ] O layout aguenta as larguras suportadas e zoom de 200%.
- [ ] Carregando não aparece como vazio; erro tem nova tentativa segura; ações destrutivas são deliberadas.
- [ ] Um percurso cognitivo e um teste de tarefa realista cobrem cada jornada crítica.

Veja `frontend-modules/reference/components.md` e `review-checklist.md`.

### Checklist mobile

- [ ] A tarefa funciona em aparelhos iOS e Android representativos.
- [ ] VoiceOver, TalkBack e fonte grande completam a mesma tarefa crítica.
- [ ] Alvos de toque têm 44 pt no iOS e 48 dp no Android.
- [ ] Gesto/botão de voltar, app em segundo plano, reinício, perda de rede e sessão expirada são deliberados.
- [ ] Permissão negada tem alternativa e não cria laço de pedidos.
- [ ] Conteúdo offline mostra prontidão, progresso, cancelamento, nova tentativa, última sincronização e remoção.
- [ ] Jornadas com câmera têm alternativa sem câmera e não anunciam nem registram em log o conteúdo lido.
- [ ] Afirmações de desempenho vêm de builds de release em aparelhos representativos.
- [ ] Um percurso cognitivo e um teste de tarefa realista cobrem cada jornada crítica.

Veja `mobile-modules/reference/components-accessibility-and-performance.md`, `device-capabilities.md`, `offline-and-storage.md` e `review-checklist.md`.

### Operação de equipe e alta pressão

Um fluxo de equipe precisa de mais que o caminho feliz normal. Simule: fila contínua e operação repetida; uso com uma mão; pouca luz e câmera negada; rede intermitente ou ausente; bateria e armazenamento baixos; dados offline vencidos ou quase vencidos; dois aparelhos agindo no mesmo recurso; um conflito que não pode travar a próxima pessoa; papel revogado, troca de conta e evento errado.

Mantenha visível o evento/contexto atual. Dê retorno curto e multimodal, sem depender só de cor, som ou vibração. A sincronização em segundo plano não pode parar uma operação local válida, a não ser que a spec exija. Metas como tempo de leitura, tempo de rearmar ou vazão da fila são decisões de produto: meça uma linha de base e aprove a meta na spec, em vez de copiar a promessa de um fornecedor.

### Base de acessibilidade

Use a [WCAG 2.2](https://www.w3.org/TR/WCAG22/) junto com as orientações de cada plataforma: [Apple Human Interface Guidelines](https://developer.apple.com/design/), [acessibilidade no Android](https://developer.android.com/guide/topics/ui/accessibility/apps), [acessibilidade no React Native](https://reactnative.dev/docs/accessibility).

Ferramentas automáticas ajudam a achar defeitos, mas não aprovam uma jornada. Combine-as com navegação por teclado ou pelo aparelho e com pessoas completando a tarefa: axe ou equivalente para semântica web; Lighthouse como sinal de apoio, não veredito de UX; Android Accessibility Scanner; Xcode Accessibility Inspector; VoiceOver e TalkBack em aparelho real.

### Offline e permissões

No desenho offline, defina o subconjunto crítico que precisa funcionar, os dados guardados, o dono, a idade, a validade, a remoção, a nova tentativa e o comportamento em conflito. Referência: [orientação offline-first do Android](https://developer.android.com/topic/architecture/data-layer/offline-first).

Peça câmera, notificações, biometria ou localização só quando a pessoa escolhe a ação que precisa disso. Explique o benefício antes e trate negação, restrição, indisponibilidade e volta das configurações do sistema. Referência: [permissão de notificação em tempo de execução no Android](https://developer.android.com/develop/ui/compose/notifications/notification-permission).

### Falhas comuns

- desenhar telas antes de combinar a jornada de ponta a ponta;
- copiar a tela vizinha como padrão de arquitetura ou de UX;
- criar abas para features que ainda não existem;
- mostrar estado técnico em vez de uma decisão ou ação de recuperação;
- pedir todas as permissões na primeira abertura;
- usar cor, toast, vibração ou som como único retorno;
- esconder um checkout ou fluxo de equipe ruim dentro de uma taxa média de sucesso;
- tratar captura gerada, scan automático ou E2E passando como validação com usuário;
- fazer a pessoa evitar pagamento duplicado seguindo instruções em vez de o sistema bloquear;
- obrigar a equipe a esperar sincronização depois de cada leitura;
- registrar dado pessoal na evidência de UX.

### Definição de pronto

Uma mudança de UI/UX está pronta quando:

1. spec e fluxo concordam;
2. navegação e passos críticos foram inspecionados antes da implementação;
3. tarefas representativas foram testadas e medidas;
4. acessibilidade e casos de interrupção passam;
5. a implementação segue a skill de arquitetura adequada e, com Design Scope, o `DESIGN.md`;
6. todo achado da passagem foi corrigido ou decidido explicitamente;
7. a segunda passagem não tem achado novo;
8. a evidência não contém dado pessoal ou sensível desnecessário.

O material de referência desta seção está resumido e parafraseado. Siga os links para a orientação original.

## Receitas por situação

| Situação | Caminho |
|---|---|
| Feature nova com tela | `specify` (Design Scope) → `plan` (decisão de página) → `flows` → `tasks` → `analyze` → `implement` → passagem do roteiro → `code-analyze` |
| Feature só de backend | `specify` (sem Design Scope) → `plan` → `tables` se muda banco → `tasks` → `analyze` → `implement`; régua `backend-modules` + `clean-code` |
| Melhorar o design de um projeto existente | `extract-tokens` → confirmar rascunho → refinar ou redesenhar → uma tela por vez com o padrão da família → scan de telas antes e depois |
| Refatorar um módulo legado | medir o módulo contra a skill de arquitetura (lista de divergências) → spec de refatoração com o comportamento preservado → testes antes → passos pequenos |
| Revisar uma PR | `code-analyze` com base, branch, spec e roteiros |
| "Está lento" | `backend-modules` → `queries.md`: medir, achar N+1/over-fetching, índice, paginação; cache só depois |
| Antes de abrir a PR | passagem completa do fluxo (18 pontos, segunda rodada, `verify-matrix` sem falha) |

## Precedência entre skills

```
lei, segurança e acessibilidade
  └► requisito explícito (spec)
       └► constituição, ADRs e DESIGN.md do projeto
            └► a skill dona do assunto:
                 estrutura, fronteiras, dados, URL, segurança ─► backend / frontend / mobile-modules
                 intenção visual (cor, tipo, composição, movimento) ─► visual-design
                 dentro da função (nomes, erros, testes, pacote novo) ─► clean-code
                      └► convenção local (formatação, alias, nomes de script)
```

- Estrutura nunca vem "da tela vizinha" ou "do outro módulo": a régua é a skill; o código existente é medido contra ela.
- Convenções **mecânicas** do projeto (formatação, alias de import, nomes de script, biblioteca de UI já instalada) são reaproveitadas.
- Quando o contexto pede exceção a uma regra, o motivo é escrito — nunca silencioso.

## Acordos de trabalho que o kit assume

- **Spec primeiro, código depois.** Mudança de rumo é uma spec nova ou uma edição explícita do dono, não um desvio silencioso.
- **A estrutura vem das skills, não do módulo vizinho.** O código existente é medido contra as skills; não é o modelo.
- **Scripts listam, pessoas julgam.** Nenhum script aplica mudança ou aprova célula da matriz; o agente lê, julga e pergunta.
- **O histórico mora no git.** Sem cópias ou logs de desenhos e diagramas; faça commit dos arquivos gerados antes de editá-los.
- **Checagens pequenas e relacionadas nos commits, a suíte completa no CI da pull request.** Os templates opcionais dão os pontos de extensão; cada repositório é dono dos comandos reais.
- **Conventional Commits**, e nenhum commit ou PR sem o dono pedir.
- **Ferramentas em inglês, documentos no idioma do projeto.**

## Situação dos idiomas

Skills, scripts e templates estão em inglês. Este README é o único arquivo bilíngue (inglês e português do Brasil, com o mesmo conteúdo). O `roteiro-template.md` e as notas de status do `tables-dbml.mjs` ainda estão em português (funcionam como estão); a tradução está planejada. A matriz e os relatórios da passagem seguem o `project.locale` (`en`, `pt-BR`).

## Atualização

- **O kit**: `git pull`, depois `./install.sh --template --project seu-projeto --force --only .claude/skills,.specify/scripts/node,.specify/templates/overrides,.specify/templates/roteiro-template.md,.specify/sdd.config.schema.json`. Seu `sdd.config.json`, `CLAUDE.md`, `extensions.yml` e constituição não são tocados.
- **Spec-kit**: atualize com o Specify CLI (`specify init --here --ai claude --script ps`; veja a documentação do spec-kit). Ele regenera as skills `speckit-*` e os próprios templates; depois confira se o `.specify/extensions.yml` ainda tem os hooks do kit e se os passos do kit (Visual Identity, Design Scope) continuam nos comandos. Para a variante bash use `--script sh` e troque a chamada de pré-requisitos no `speckit-flows` (a skill já documenta as duas).

## Desenvolvendo o kit

```bash
npm test
```

Roda os testes dos scripts de passagem (contra uma fixture pequena de Next + Nest e uma API falsa), do instalador, dos scripts de fluxograma e de tabelas, e da skill de design. Não há dependência para instalar. `node scripts/check-provenance.mjs` e `node scripts/check-integrations.mjs` verificam os registros de procedência e os manifestos das integrações.

## Licença e avisos de terceiros

[MIT](LICENSE). O kit traz material de terceiros, listado com o texto das licenças em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md): arquivos gerados pelo GitHub Spec Kit (MIT), regras e dados adaptados para o `visual-design` e o scan de design (Apache-2.0 e MIT), e as fontes das prévias dos arquétipos (SIL Open Font License 1.1). Esse arquivo precisa ficar separado: essas licenças exigem que os avisos acompanhem toda cópia, e o `scripts/check-provenance.mjs` o confere contra o `provenance.json`.
