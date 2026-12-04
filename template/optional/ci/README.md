# Optional CI workflow

This optional template installs `.github/workflows/ci.yml`. It is stack-neutral and runs only for pull requests.

Out of the box it checks:

- unresolved merge markers;
- whitespace errors introduced by the pull-request diff;
- least-privilege workflow permissions;
- cancellation of obsolete runs for the same pull request;
- a bounded job timeout.

The baseline deliberately does not guess a runtime, package manager, database, test runner, or branch name. Before making the check required, edit the workflow to:

1. set the repository's protected target branches;
2. install dependencies from the lockfile;
3. call repository-owned commands for typecheck/compile, non-mutating lint, all unit tests, integration/E2E tests, and the production build;
4. provision disposable services and test-only credentials when integration tests need them;
5. add dependency and secret checks appropriate to the repository;
6. pin every third-party action to a verified full commit SHA;
7. use unique job names and require those checks in the branch protection rule.

Do not claim that the project is fully validated while the workflow contains only the structural baseline.

## Installer selection

Interactive full installation presents one checkbox list for optional project modules. Automated installation uses:

```text
install.sh  --template ... --project-modules ci,commit-message,pre-commit,pre-push,github-issues,github-pr,adr,boundaries
install.ps1 -Template ... -ProjectModules ci,commit-message,pre-commit,pre-push,github-issues,github-pr,adr,boundaries
```

Pass `none` for a core-only installation. Omitting the option in automation preserves the pre-modular defaults; interactive installation always presents the individual checkbox list. Existing files are preserved unless the installer is run with its explicit force option.

## Research basis

The template follows GitHub's guidance on least privilege, immutable workflow dependencies, concurrency cancellation, dependency caching, and required status checks. Project commands remain owned by the repository so local hooks and CI can execute the same behavior.
