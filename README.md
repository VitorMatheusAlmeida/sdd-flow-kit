# sdd-flow-kit

An agent-neutral **spec-driven development** setup with full project integrations for Claude, Kiro, Codex/Agents, Cursor, Copilot, and Gemini. Portable skills have one canonical English source under `template/common/skills`; integration-specific paths and instructions live under `template/integrations`.

## Integration support and installer contract

| Integration | Full kit | Portable skills | Project skills path |
|---|---:|---:|---|
| Claude | yes | yes | `.claude/skills` |
| Kiro | yes | yes | `.kiro/skills` |
| Codex / Agents | yes | yes | `.agents/skills` |
| Cursor | yes | yes | `.cursor/skills` |
| Copilot | yes | yes | `.github/skills` |
| Gemini | yes | yes | `.gemini/skills` |

Full installation requires an explicit integration (`--agent` / `-Agent`) and creates `.specify/integration.json` plus `.specify/init-options.json`. Use `--list-integrations` / `-ListIntegrations` to inspect capabilities. Result classes are: `0` success, `2` invalid input or unsupported capability, `3` managed-content conflict, `4` check drift, and `5` application failure. Existing files are preserved unless `--force` / `-Force` is explicit. Node.js is not required by either native installer. During an interactive full installation, the installer offers to install the latest Node.js LTS when version 22 or newer is unavailable. Automated runs can use `--install-node` / `-InstallNode` or opt out explicitly with `--skip-node` / `-SkipNode`.

The kit includes:

- **[GitHub Spec Kit](https://github.com/github/spec-kit)**, already installed (Claude integration): `/speckit-specify → /speckit-plan → /speckit-tasks → /speckit-implement`.
- **Flowcharts and walkthrough scripts** per feature (`speckit-flows`): a detailed `fluxos.drawio` you can edit in draw.io (the whole process map on the first page, then one page per journey), and one test script per user journey. Your edits to the drawing are read, judged and turned into impact on scripts, spec and tasks; rules that change in the spec after the drawing (a clarification, a review) are laid over the drawing and the scripts, from the base the drawing records.
- **Table diagrams** per feature (`speckit-tables`): one `tabelas.planejado.dbml` to paste into [dbdiagram.io](https://dbdiagram.io), with only the tables of the spec as they will be (new and changed), the tables they reference and the enums they use, so it opens on its own. A checker lists what changes against the current schema; your edits made in dbdiagram are judged before they are kept.
- **Findings menu** after every analysis (`speckit-triage`): `/speckit-analyze` ends in a selectable menu, one question per finding, explaining what is wrong and why it matters, with the solution options (recommended first); the chosen ones are applied to the feature artifacts.
- **Flow walkthroughs** (`flow-walkthrough`): a manual test battery with fixes for each journey — 18 points per screen and route, a matrix generated from the code, scans of code, API, security, accounts and screens, captures at every viewport, and a second round before the PR.
- **Code-quality skills**: `clean-code`, `backend-modules` (NestJS + Prisma module structure, cross-module writes, queries, cache, queues and security), `frontend-modules` (React + Next.js App Router: scope × type, boundaries, contract generated from OpenAPI, data and URL state, security), `mobile-modules` (React Native + Expo for iOS and Android: scope × type with domain-free device drivers, boundaries, types generated from OpenAPI, navigation and links, offline, device capabilities, security, release; review items `MM-01`..`MM-10`) — the three module skills never depend on one another; each uses `clean-code` as its only skill baseline, which holds the rules inside a function and never mentions them — and `code-analyze` (reviews that hunt bugs and flow problems and measure the code against every checklist of those skills).
- **Project hygiene**: ADR templates, Prettier defaults, Conventional Commits, and Husky hooks that format and test staged files before commit and run full available lint, typecheck, test, and build gates before push.

Every project fact has one owner: what the code, the seed or an env file already states is read from there, and `sdd.config.json` holds only what no other file owns. No skill hard-codes a path, an account or a rule of your project.

## How it fits together

`/speckit-flows` and `/speckit-tables` are optional but recommended, like `/speckit-clarify`: the spec-kit hooks suggest them at the right point of the cycle, and they run only when you invoke them. Skip one only when the feature has nothing for it (no journeys, no tables). `/speckit-triage` is the exception: it runs automatically after every `/speckit-analyze`.

```text
/speckit-specify ─► spec.md (flows, preserved behaviour for refactors)
/speckit-plan ────► plan.md, data-model, contracts
                    └─ recommended ─► /speckit-tables ─► tabelas.planejado.dbml (dbdiagram)
                                    └ /speckit-flows ──► fluxos.drawio + roteiros/R##-*.md
/speckit-tasks ───► tasks.md
                    └─ recommended ─► /speckit-flows ──► one "walkthrough of R##" task per script
/speckit-analyze ─► findings report
                    └─ automatic ───► /speckit-triage ─► one question per finding, chosen fixes applied
/speckit-implement► code
                    └─ recommended ─► /speckit-tables ─► planned file checked against the real schema
/speckit-converge ◄─ recommended ──── absorb your edits to fluxos.drawio and tabelas.planejado.dbml (judged, not blindly applied)
walkthrough R## ──► flow-walkthrough: matrix-R##.md, scans, captures, fixes, second round ─► PR on request
```

## What is in the repository

```text
sdd-flow-kit/
├── install.sh  install.ps1     # installers (bash and PowerShell, no Node): the whole kit or only skills
├── template/                   # ← what goes into your project (mirrors a project root)
│   ├── sdd.config.json         # THE file to configure
│   ├── CLAUDE.md               # project instructions for Claude Code (adapt it)
│   ├── .claude/skills/
│   │   ├── speckit-*/          # spec-kit commands (generated by the Specify CLI)
│   │   ├── speckit-flows/      # flowchart + walkthrough scripts
│   │   ├── speckit-tables/     # dbdiagram tables
│   │   ├── speckit-triage/     # selectable menu of the analysis findings
│   │   ├── flow-walkthrough/   # 18 points, matrix, scan scripts (Node, no dependencies)
│   │   ├── clean-code/  backend-modules/  frontend-modules/  mobile-modules/  code-analyze/
│   ├── .specify/
│   │   ├── extensions.yml      # hooks that call speckit-flows, speckit-tables and speckit-triage
│   │   ├── sdd.config.schema.json
│   │   ├── memory/constitution.md   # blank: write yours with /speckit-constitution
│   │   ├── scripts/powershell/ # spec-kit scripts
│   │   ├── scripts/node/       # flows-drawio.mjs, tables-dbml.mjs
│   │   └── templates/          # spec-kit templates, overrides, roteiro-template.md
│   ├── .husky/                 # pre-commit, commit-msg and pre-push quality gates
│   ├── docs/adr/               # ADR workflow and decision template
│   ├── prettier.config.mjs  .prettierignore
│   ├── lint-staged.config.mjs  commitlint.config.mjs  eslint.boundaries.mjs
│   └── .github/                # issue and PR templates
└── tests/                      # tests of the kit itself (npm test)
```

## Requirements

| Tool | Why | Required |
|---|---|---|
| [Claude Code](https://claude.com/claude-code) | runs the skills and the spec-kit commands | yes |
| Node.js **22+** | walkthrough, flow, table, manifest, formatting, and test scripts; the installer can offer the latest LTS | for those features |
| git | history is the base for "what changed" in drawings and diagrams | yes |
| PowerShell (Windows PowerShell 5.1, or [PowerShell 7](https://learn.microsoft.com/powershell/scripting/install/installing-powershell) `pwsh` on macOS/Linux) | the bundled spec-kit scripts are the PowerShell variant | yes |
| Chrome or Edge | screen scans and captures (headless, no extension). Other path: set `SDD_BROWSER` | for walkthroughs |
| [draw.io](https://www.drawio.com) (desktop, VS Code extension or app.diagrams.net) | to view and edit `fluxos.drawio` | to edit flows |
| Prisma + [`prisma-dbml-generator`](https://www.npmjs.com/package/prisma-dbml-generator) | produces `dbml/schema.dbml`, the source of the table diagrams | for tables |
| [Specify CLI](https://github.com/github/spec-kit) | only to upgrade spec-kit or switch to the bash variant | optional |

The code-quality skills assume a **NestJS + Prisma** backend and a React/Next frontend; the walkthrough discovers screens and routes for `next-app-router` and `nestjs`, and works with any stack in `manual` mode.

## Install

```bash
git clone https://github.com/VitorMatheusAlmeida/sdd-flow-kit.git
./sdd-flow-kit/install.sh --template --project path/to/your-project --agent kiro --dry-run
./sdd-flow-kit/install.sh --template --project path/to/your-project --agent kiro --install-node
```

```powershell
.\sdd-flow-kit\install.ps1 -Template -Project path\to\your-project -Agent kiro -DryRun
.\sdd-flow-kit\install.ps1 -Template -Project path\to\your-project -Agent kiro -InstallNode
```

Run without flags, the installer asks whether you want the whole kit or only skills. The whole kit copies `template/` into the project and **never overwrites** an existing file: it lists the ones it kept so you can merge them by hand (`--force` / `-Force` overwrites, `--only` / `-Only <prefix,...>` limits the copy). Copying `template/` by hand works too — remember the dotfolders (`.claude`, `.specify`, `.husky`, `.github`).

**Already using spec-kit?** Copy only the kit's additions and keep your installation:

```bash
./sdd-flow-kit/install.sh --template --project your-project --only .claude/skills/speckit-flows,.claude/skills/speckit-tables,.claude/skills/speckit-triage,.claude/skills/flow-walkthrough,.claude/skills/clean-code,.claude/skills/backend-modules,.claude/skills/frontend-modules,.claude/skills/mobile-modules,.claude/skills/code-analyze,.specify/scripts/node,.specify/templates/overrides,.specify/templates/roteiro-template.md,.specify/sdd.config.schema.json,sdd.config.json
```

Then add the hooks of `template/.specify/extensions.yml` to your `.specify/extensions.yml`.

### Install skills for your agent (no Node, no Python)

Download or clone this repository and run the installer for your system. It asks, with a checkbox list in the terminal, **where** to install (the current folder, another folder or your user account), **which agents** you use and **which skills** you want. It needs nothing but what the system already has: PowerShell on Windows, bash on macOS and Linux.

```powershell
# Windows (PowerShell 5.1 or 7)
.\install.ps1
# if scripts are blocked: powershell -ExecutionPolicy Bypass -File .\install.ps1
```

```bash
# macOS and Linux
./install.sh
```

Keys: up/down move, space selects, `a` toggles all, enter confirms, `q` quits.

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

To skip the questions, pass flags (bash: `--project`, `--agent`, `--skills`, `--user`, `--dry-run`, `--force`, `--check`; PowerShell: `-Project`, `-Agent`, `-Skills`, `-User`, `-DryRun`, `-Force`, `-Check`):

```bash
./install.sh --project ~/code/my-app --agent cursor,gemini --skills mobile-modules,frontend-modules
./install.sh --project ~/code/my-app --agent cursor,gemini --skills mobile-modules,frontend-modules --check   # exit 0 conforming, 1 drift
./install.sh --user --agent codex --skills mobile-modules --dry-run                                           # the plan, nothing written
```

```powershell
.\install.ps1 -Project C:\code\my-app -Agent cursor,gemini -Skills mobile-modules,frontend-modules
.\install.ps1 -Project C:\code\my-app -Agent cursor,gemini -Skills mobile-modules,frontend-modules -Check
```

`both` means `claude` plus `kiro`; `all` means every agent above. Agents that share a folder are installed once.

- Each skill is installed as a unit, and an update replaces the whole skill and removes files that no longer exist in the kit.
- With several agents, all targets are written or none (rollback on failure).
- A skill you edited locally, or one installed without a manifest, is a **conflict** and is not overwritten; `--force` / `-Force` replaces it.
- `--check` / `-Check` only reads: it compares the exact file set and hashes with the kit, rejects stale files and a missing manifest.
- The manifest `<skills>/.sdd-flow-kit-manifest.json` records the kit commit and the hash of every file. Both installers (`install.sh`, `install.ps1`) write and read the same format.
- Without `--skills`, the default set is `clean-code`, `backend-modules`, `frontend-modules`, `mobile-modules`, `code-analyze` and `flow-walkthrough`. The `speckit-*` skills are listed too, but they depend on `.specify/`; use the whole-kit install (`--template` / `-Template`) for those.
- `backend-modules`, `frontend-modules`, `mobile-modules` and `code-analyze` link to `clean-code`; choosing any of them installs `clean-code` too.

**Skills for every project** (optional): `--user` / `-User` installs the chosen skills in your user account instead of a project. Remove the project copies afterwards to avoid two versions. The `speckit-*` skills always stay per project, because they depend on `.specify/`.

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
| `walkthrough` | `outputDir`, `testDataPrefix`, `designSkill`, `domainRules` (your pricing/refund/legal documents), `decisions` (`dbIdsInUrl`, `urlLanguage`, `sentenceCase`), `text.pluralNouns`, and optional `viewports`, `minTouchTargetPx`, `notFoundText`, `selectors.toast`, `sensitiveKeys`, `personKeys`, `codeRules` |

### 2. Constitution

Run `/speckit-constitution` and write the project principles. The bundled `constitution.md` is spec-kit's blank template.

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

### 4. Quality gates (husky + lint-staged + commitlint)

```bash
npm i -D husky lint-staged @commitlint/cli @commitlint/config-conventional prettier
npm pkg set scripts.prepare=husky
npm run prepare
```

The kit ships three hooks:

- `.husky/pre-commit` uses the already-installed `lint-staged` binary. It formats and lints staged files, runs related tests, and validates Prisma when applicable.
- `.husky/commit-msg` validates Conventional Commits without downloading packages during the commit.
- `.husky/pre-push` runs every available `lint`, `typecheck`, `test`, and `build` script. Missing scripts are skipped, but a failing configured gate blocks the push.

The hooks deliberately use `--no-install` where `npx` is required, so a commit cannot silently fetch and execute a package. `lint-staged.config.mjs` runs on staged files only:

- `eslint --fix --max-warnings=0` and `prettier --write`;
- **`jest --bail --findRelatedTests --passWithNoTests`**: the tests you created or changed, plus every test that imports a changed file. With Vitest, use `vitest related --run`;
- `prisma format` and `prisma validate` when the schema changes.

A failure blocks the commit. The full suite still runs in CI.

### 5. Architecture Decision Records

Use `docs/adr/0000-template.md` for decisions that future work must respect: module and data ownership, contracts, persistence, security boundaries, infrastructure, compatibility, or operational responsibility. The template requires alternatives, consequences, security and privacy impact, migration, validation, rollback, and explicit review triggers.

Keep accepted ADRs immutable. When a decision changes, create the next numbered ADR and mark the previous one as superseded. `docs/adr/README.md` documents the statuses and workflow.

### 6. Architecture rules in ESLint (NestJS + Prisma)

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

- **`CLAUDE.md`**: adapt it — it tells Claude where project facts live and the quality bar.
- **`.github/`**: issue (story, bug) and PR templates; set a specs link in `ISSUE_TEMPLATE/config.yml` if you want one.
- **Captures**: walkthrough captures can be large. Commit the ones that are evidence, or ignore the automatic ones: `specs/**/captures-*/auto/` in `.gitignore`.

## Use

| Command | What happens |
|---|---|
| `/speckit-specify <description>` | creates `specs/NNN-name/spec.md`; the spec lists its flows (journeys) and, for a refactor, the behaviour that must not change |
| `/speckit-plan` | plan, data model, contracts; then the hooks recommend `/speckit-tables` (`tabelas.planejado.dbml`) and `/speckit-flows` (`fluxos.drawio` + `roteiros/`) |
| `/speckit-clarify` after the flows exist | the hook recommends `/speckit-flows`, which lists what changed in spec, plan, data model and contracts since the drawing last absorbed them (`spec-diff`), lays it over the drawing and the scripts and records the new base (`spec-mark`) |
| edit `fluxos.drawio` / `tabelas.planejado.dbml` | commit the generated files first; then edit freely. The next `/speckit-flows` or `/speckit-tables` (or `/speckit-converge`) reads the diff against git, judges each change and applies only what is valid — intent changes are asked, never assumed |
| `/speckit-tasks` | tasks, plus one walkthrough task per flow script |
| `/speckit-analyze` | the report of inconsistencies across spec, plan and tasks; then `/speckit-triage` runs on its own: a selectable menu, one question per finding with its solution options, and the chosen ones applied |
| `/speckit-implement` | implementation; the table diagram is regenerated from the real schema |
| `/speckit-converge` | absorbs drawing and diagram edits, then adds the work still missing as tasks |
| walkthrough of a flow | ask Claude to do the walkthrough of `R01` (skill `flow-walkthrough`); it fills `flows.json`, runs the inventory, the scans and the captures, fixes, does the second round and closes with `verify-matrix.mjs` |
| review | ask for a review of the branch or PR (skill `code-analyze`) |

The walkthrough scripts can also run by hand, from the project:

```bash
node .claude/skills/flow-walkthrough/scripts/inventory.mjs --flow R01
node .claude/skills/flow-walkthrough/scripts/scan-code.mjs --flow R01 > specs/001-x/passagem/scan-code-R01.md
node .claude/skills/flow-walkthrough/scripts/show-config.mjs   # what was read, and from where
node .claude/skills/flow-walkthrough/scripts/scan-accounts.mjs --flow R01 --password <seed password>
node .claude/skills/flow-walkthrough/scripts/verify-matrix.mjs specs/001-x/passagem/matrix-R01.md
```

## Working agreements the kit assumes

- **Spec first, then code.** A change of direction is a new spec or an explicit edit by the owner, not a silent drift.
- **Structure comes from the skills, not from the neighbouring module.** Existing code is measured against the skills; it is not the template.
- **Scripts list, people judge.** No script applies a change or approves a matrix cell; the agent reads, judges and asks.
- **History lives in git.** No copies or logs of drawings and diagrams; commit the generated files before editing them.
- **Small, related tests on every commit; the full suite in CI.**
- **Conventional Commits**, and no commit or PR without the owner asking.
- **Tooling in English, documents in the project language.**

## Language status

New content of the kit is in English, including `clean-code`, `backend-modules`, `frontend-modules`, `mobile-modules` and `code-analyze`. The `roteiro-template.md` and the status notes of `tables-dbml.mjs` are still in Brazilian Portuguese (they work as they are); their translation is planned. The walkthrough matrix and reports already follow `project.locale` (`en`, `pt-BR`).

## Upgrading

- **The kit**: `git pull`, then `./install.sh --template --project your-project --force --only .claude/skills,.specify/scripts/node,.specify/templates/overrides,.specify/templates/roteiro-template.md,.specify/sdd.config.schema.json`. Your `sdd.config.json`, `CLAUDE.md`, `extensions.yml` and constitution are not touched.
- **Spec-kit**: upgrade with the Specify CLI (`specify init --here --ai claude --script ps`; see the spec-kit docs). It regenerates the `speckit-*` skills and its own templates; afterwards check that `.specify/extensions.yml` still has the kit hooks. For the bash variant use `--script sh` and change the prerequisites call in `speckit-flows` accordingly (the skill already documents both).

## Developing the kit

```bash
npm test
```

Runs the tests of the walkthrough scripts (against a small Next + Nest fixture and a fake API), the installer, and the flowchart and table scripts. No dependencies to install.

## License

[MIT](LICENSE). Bundles files generated by GitHub Spec Kit (MIT) — see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
