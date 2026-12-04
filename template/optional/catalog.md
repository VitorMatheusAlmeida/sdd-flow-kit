# Optional project modules

The installer reads this file to explain the module under the cursor. Keep each module under a level-two heading whose name matches the installer ID.

## ci

### Purpose

Adds an honest pull-request diff-hygiene baseline. It rejects unresolved merge markers and whitespace errors, cancels obsolete runs, uses least privilege, and has a bounded timeout.

### Installs

- `.github/workflows/ci.yml`

### Requirements

- A GitHub repository with GitHub Actions enabled.
- Project-specific commands must be configured after installation.

### Configure after installation

Add lockfile installation, typecheck or compilation, non-mutating lint, all unit tests, integration and E2E tests, and the production build. The initial check is deliberately named `PR / Diff hygiene`; it is not full project validation.

## commit-message

### Purpose

Rejects commit messages that do not follow Conventional Commits. This keeps history searchable and supports automated changelogs and releases.

### Installs

- `.husky/commit-msg`
- `commitlint.config.mjs`

### Requirements

- Node.js and npm.
- Husky, `@commitlint/cli`, and `@commitlint/config-conventional` installed as project dev dependencies.
- Husky activated through the project's package-manager setup.

### Configure after installation

Adjust allowed types and scopes to the repository's release policy before making the hook mandatory for the team.

## pre-commit

### Purpose

Formats supported staged text files before a commit. The baseline is intentionally stack-neutral and does not pretend to run framework-specific lint or tests.

### Installs

- `.husky/pre-commit`
- `lint-staged.config.mjs`
- `prettier.config.mjs`
- `.prettierignore`

### Requirements

- Node.js and npm.
- Husky, lint-staged, and Prettier installed as project dev dependencies.

### Configure after installation

Add repository-specific non-mutating lint and related-test commands only after confirming that each command accepts the staged file list supplied by lint-staged.

## pre-push

### Purpose

Runs the repository-owned validation selected for push time. It fails closed instead of silently succeeding without checks.

### Installs

- `.husky/pre-push`

### Requirements

- Node.js, npm, and Husky.
- A `scripts.prepush` entry in `package.json`.

### Configure after installation

Define `scripts.prepush` with the checks appropriate before network submission, such as typecheck, build, and tests related to commits not present on the remote. Keep the complete suite in pull-request CI.

## github-issues

### Purpose

Provides structured bug and feature issue forms so reports include context, reproduction, expected behavior, acceptance criteria, and security considerations.

### Installs

- `.github/ISSUE_TEMPLATE/bug.md`
- `.github/ISSUE_TEMPLATE/feature.md`
- `.github/ISSUE_TEMPLATE/config.yml`

### Requirements

- A GitHub repository. No runtime or package dependency.

### Configure after installation

Adapt labels, contact links, language, and required sections to the repository's support and triage process.

## github-pr

### Purpose

Provides a pull-request template for scope, linked specification, validation evidence, migrations, security, compatibility, and rollout notes.

### Installs

- `.github/pull_request_template.md`

### Requirements

- A GitHub repository. No runtime or package dependency.

### Configure after installation

Align the checklist with required status checks, review policy, deployment process, and the repository's definition of done.

## adr

### Purpose

Adds a lightweight Architecture Decision Record process for durable choices about boundaries, data ownership, contracts, security, infrastructure, migration, and operations.

### Installs

- `docs/adr/README.md`
- `docs/adr/0000-template.md`

### Requirements

- Markdown and a team review process. No runtime dependency.

### Configure after installation

Choose decision owners and review triggers. Keep accepted ADRs immutable; supersede them with a new numbered record instead of rewriting history.

## boundaries

### Purpose

Adds an example ESLint flat-config that enforces a NestJS and Prisma `Controller -> Service -> Repository` boundary and detects import cycles.

### Installs

- `eslint.boundaries.mjs`

### Requirements

- A NestJS and Prisma backend using ESLint flat config.
- `eslint-plugin-import` installed as a dev dependency.

### Configure after installation

Adapt Prisma service paths, source folders, aliases, test exclusions, and architectural rules. Do not select this module for another stack unless you intend to rewrite the example.
