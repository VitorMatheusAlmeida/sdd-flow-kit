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

Full installation accepts one or more integrations (`--agent claude,kiro` / `-Agent claude,kiro`), installs each selected skill set and instruction overlay, and records the complete list in `.specify/integration.json` and `.specify/init-options.json`. The first selected integration remains the compatibility default for tools that understand only one `ai` value. Use `--list-integrations` / `-ListIntegrations` to inspect capabilities. Result classes are: `0` success, `2` invalid input or unsupported capability, `3` managed-content conflict, `4` check drift, and `5` application failure. Existing files are preserved unless `--force` / `-Force` is explicit. Node.js is not required by either native installer. During an interactive full installation, the installer offers to install the latest Node.js LTS when version 22 or newer is unavailable. Automated runs can use `--install-node` / `-InstallNode` or opt out explicitly with `--skip-node` / `-SkipNode`.

The kit includes:

- **[GitHub Spec Kit](https://github.com/github/spec-kit)**, already installed (Claude integration): `/speckit-specify → /speckit-plan → /speckit-tasks → /speckit-implement`.
- **Flowcharts and walkthrough scripts** per feature (`speckit-flows`): a detailed `fluxos.drawio` you can edit in draw.io (the whole process map on the first page, then one page per journey), and one test script per user journey. Your edits to the drawing are read, judged and turned into impact on scripts, spec and tasks; rules that change in the spec after the drawing (a clarification, a review) are laid over the drawing and the scripts, from the base the drawing records.
- **Table diagrams** per feature (`speckit-tables`): one `tabelas.planejado.dbml` to paste into [dbdiagram.io](https://dbdiagram.io), with only the tables of the spec as they will be (new and changed), the tables they reference and the enums they use, so it opens on its own. A checker lists what changes against the current schema; your edits made in dbdiagram are judged before they are kept.
- **Findings menu** after every analysis (`speckit-triage`): `/speckit-analyze` ends in a selectable menu, one question per finding, explaining what is wrong and why it matters, with the solution options (recommended first); the chosen ones are applied to the feature artifacts.
- **Flow walkthroughs** (`flow-walkthrough`): a manual test battery with fixes for each journey — 18 points per screen and route, a matrix generated from the code, scans of code, API, security, accounts and screens, captures at every viewport, and a second round before the PR.
- **UI and UX workflow**: [`UI-UX-GUIDE.md`](UI-UX-GUIDE.md) explains the complete path from user outcome to flowchart, cognitive walkthrough, tree testing, realistic task test, implementation, accessibility evidence, staff simulation, and second walkthrough. It distinguishes product decisions from reusable engineering rules.
- **Code-quality skills**: `clean-code`, `backend-modules` (NestJS + Prisma module structure, cross-module writes, queries, cache, queues and security), `frontend-modules` (React + Next.js App Router: scope × type, boundaries, contract generated from OpenAPI, data and URL state, security, journey learnability and task evidence), `mobile-modules` (React Native + Expo for iOS and Android: scope × type with domain-free device drivers, boundaries, types generated from OpenAPI, navigation and links, offline, device capabilities, security, journey learnability, accessibility and release; review items `MM-01`..`MM-10`) — the three architecture skills never depend on one another; each uses `clean-code` as its only skill baseline — and `code-analyze` (reviews bugs and flow problems against `clean-code` plus only the architecture skills installed for that repository).
- **Selectable project hygiene**: independent modules for ADRs, Prettier-on-staged-files, Conventional Commit messages, a repository-owned pre-push gate, GitHub issue/PR templates, architecture boundaries, and PR diff hygiene.

Every project fact has one owner: what the code, the seed or an env file already states is read from there, and `sdd.config.json` holds only what no other file owns. No skill hard-codes a path, an account or a rule of your project.

## How it fits together

`/speckit-flows`, `/speckit-tables` and `/speckit-clarify` are conditional tools, not routine ceremony. The command that has enough context suggests one only when it applies: flows for a user-facing journey/screen/navigation change; tables for persisted schema changes; clarify for material ambiguity. An existing `fluxos.drawio` or `tabelas.planejado.dbml` is updated when later work changes it. `/speckit-triage` is the exception: it runs automatically after every `/speckit-analyze`.

```text
/speckit-specify ─► spec.md (flows, preserved behaviour for refactors)
/speckit-plan ────► plan.md, data-model, contracts
                    └─ if schema changes ─► /speckit-tables ─► tabelas.planejado.dbml (dbdiagram)
                    └─ if journey changes► /speckit-flows ──► fluxos.drawio + roteiros/R##-*.md
/speckit-tasks ───► tasks.md
                    └─ if flow exists/needed ─► /speckit-flows ─► UX gates + one walkthrough task per script
/speckit-analyze ─► findings report
                    └─ automatic ───► /speckit-triage ─► one question per finding, chosen fixes applied
/speckit-implement► code
                    └─ if planned table file exists and schema changed ─► /speckit-tables
/speckit-converge ◄─ if artifacts exist ─── absorb your edits to fluxos.drawio/tabelas.planejado.dbml
walkthrough R## ──► flow-walkthrough: matrix-R##.md, scans, captures, fixes, second round ─► PR on request
```

## Design UI and UX

Start with the user outcome, not a screen. Define the journey in the spec, draw every action/decision/error with `/speckit-flows`, inspect learnability before implementation, then observe representative users performing realistic tasks. Accessibility, interruption, recovery, offline behavior, and high-pressure staff conditions are part of the journey rather than a final visual review.

Before building screens, `visual-design` turns the constitution's Visual Identity into a committed direction and a validated `DESIGN.md`, so each product gets its own palette, type and motion instead of the defaults every generated interface converges to. Use [`UI-UX-GUIDE.md`](UI-UX-GUIDE.md) for the step-by-step method, tools, evidence form, web/mobile checklists, common failures, and definition of done. The reusable rules are also embedded in `frontend-modules` and `mobile-modules`, so installed agents apply them while planning, implementing, and reviewing.

## What is in the repository

```text
sdd-flow-kit/
├── install.sh  install.ps1
├── template/
│   ├── common/
│   │   ├── project/             # Spec Kit core, scripts, templates, and sdd.config.json
│   │   └── skills/              # one canonical, agent-neutral skill source
│   ├── module-skills.md        # descriptions used by the architecture-skill selector
│   ├── integrations/            # Claude, Kiro, Codex, Cursor, Copilot, and Gemini overlays
│   └── optional/
│       ├── ci/                  # stack-neutral pull-request workflow baseline
│       ├── commit-message/      # commit-msg hook + Commitlint
│       ├── pre-commit/          # staged formatting + lint-staged + Prettier
│       ├── pre-push/            # required repository-owned prepush script
│       ├── github-issues/       # issue forms
│       ├── github-pr/           # pull-request template
│       ├── adr/                 # architecture decision record templates
│       └── boundaries/          # NestJS + Prisma ESLint boundary example
└── tests/                       # installer, integration, script, and skill contracts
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
./sdd-flow-kit/install.sh --template --project path/to/your-project --agent claude,kiro --module-skills mobile --project-modules ci,husky,github-templates,adr --dry-run
./sdd-flow-kit/install.sh --template --project path/to/your-project --agent claude,kiro --module-skills mobile --project-modules ci,husky,github-templates,adr --install-node
```

```powershell
.\sdd-flow-kit\install.ps1 -Template -Project path\to\your-project -Agent claude,kiro -ModuleSkills mobile -ProjectModules ci,husky,github-templates,adr -DryRun
.\sdd-flow-kit\install.ps1 -Template -Project path\to\your-project -Agent claude,kiro -ModuleSkills mobile -ProjectModules ci,husky,github-templates,adr -InstallNode
```

Run without flags, the installer asks whether you want the whole kit or only skills. Interactive full installation first selects architecture skills and then presents every optional project item separately. Automation uses `--module-skills` / `-ModuleSkills` for `backend`, `frontend`, and `mobile`, and `--project-modules` / `-ProjectModules` for project files. Omitting either option preserves its former automated defaults; pass `none` for no architecture skill or for core-only project files. `clean-code` and the Spec Kit workflow skills remain installed regardless of architecture selection. Existing files are never overwritten unless `--force` / `-Force` is explicit.

| Architecture selection | Installs | Intended repository |
|---|---|---|
| `backend` | `backend-modules` | NestJS + Prisma API/server |
| `frontend` | `frontend-modules` + `visual-design` | React + Next.js App Router web app |
| `mobile` | `mobile-modules` + `visual-design` | React Native + Expo mobile app |
| `none` | no architecture module skill; `clean-code` remains | repositories that need only the neutral baseline and workflow skills |

`visual-design` (visual direction, the `DESIGN.md` contract, an offline archetype library and design review) comes with `frontend` or `mobile` and never with `backend` alone; `walkthrough.designSkill` in `sdd.config.json` defaults to it. It works fully offline: fonts, palettes, archetypes and rules ship inside the skill, and no script reaches the network.

Each architecture item shows its Purpose, Best for, Included files, and Requirements from `template/module-skills.md` while the cursor is over it. Project-module aliases `husky` and `github-templates` select their complete groups.

Interactive selectors use Up/Down or J/K to move. Enter or Space selects/deselects the item under the cursor; selection does not close the screen. Move to **Continue and confirm** and press Enter to proceed. `A` toggles all items, and `Q` or Escape cancels. The details panel wraps to the active terminal width.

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

**Already using spec-kit?** Copy only the kit's additions and keep your installation:

```bash
./sdd-flow-kit/install.sh --template --project your-project --only .claude/skills/speckit-flows,.claude/skills/speckit-tables,.claude/skills/speckit-triage,.claude/skills/flow-walkthrough,.claude/skills/clean-code,.claude/skills/backend-modules,.claude/skills/frontend-modules,.claude/skills/mobile-modules,.claude/skills/visual-design,.claude/skills/code-analyze,.specify/scripts/node,.specify/templates/overrides,.specify/templates/roteiro-template.md,.specify/sdd.config.schema.json,sdd.config.json
```

Then add the hooks of `template/.specify/extensions.yml` to your `.specify/extensions.yml`.

### Install skills for your agent (no Node, no Python)

Download or clone this repository and run the installer for your system. In **only skills** mode it asks where to install, which agents should receive the same selection, and which architecture skills (`backend`, `frontend`, `mobile`) apply. `clean-code`, `code-analyze`, and `flow-walkthrough` are always included; there is no final generic list of every Spec Kit command. It needs only PowerShell on Windows or Bash on macOS/Linux.

```powershell
# Windows (PowerShell 5.1 or 7)
.\install.ps1
# if scripts are blocked: powershell -ExecutionPolicy Bypass -File .\install.ps1
```

```bash
# macOS and Linux
./install.sh
```

Keys: Up/Down or J/K move; Enter or Space toggles a multi-select item; move to **Continue and confirm** and press Enter to proceed; `A` toggles all; `Q` or Escape cancels.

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

`both` means `claude` plus `kiro`; `all` means every agent above. Agents that share a folder are installed once.

- Each skill is installed as a unit, and an update replaces the whole skill and removes files that no longer exist in the kit.
- With several agents, all targets are written or none (rollback on failure).
- A skill you edited locally, or one installed without a manifest, is a **conflict** and is not overwritten; `--force` / `-Force` replaces it.
- `--check` / `-Check` only reads: it compares the exact file set and hashes with the kit, rejects stale files and a missing manifest.
- The manifest `<skills>/.sdd-flow-kit-manifest.json` records the kit commit and the hash of every file. Both installers (`install.sh`, `install.ps1`) write and read the same format.
- Without `--skills`, only-skills mode installs `clean-code`, `code-analyze`, `flow-walkthrough`, and the architecture skills selected by `--module-skills`. Spec Kit command skills depend on `.specify/` and belong to full installation.
- `clean-code` is always added when a custom list contains an architecture skill or `code-analyze`.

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
| `walkthrough` | `outputDir`, `testDataPrefix`, `designSkill` (default `visual-design`), `domainRules` (your pricing/refund/legal documents), `decisions` (`dbIdsInUrl`, `urlLanguage`, `sentenceCase`), `text.pluralNouns`, and optional `viewports`, `minTouchTargetPx`, `notFoundText`, `selectors.toast`, `sensitiveKeys`, `personKeys`, `codeRules` |

### 2. Constitution

Run `/speckit-constitution` and write the project principles. The bundled `constitution.md` is spec-kit's blank template plus a Visual Identity section: for frontend and mobile projects the command also fills audience, primary task and visual principles, and creates `PRODUCT.md`, `DESIGN.md` and the direction history with `visual-design`; backend-only projects drop the section.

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
- **Configure small, related checks for commits and the full suite for pull-request CI.** The optional templates provide the extension points; each repository owns the actual commands.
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
