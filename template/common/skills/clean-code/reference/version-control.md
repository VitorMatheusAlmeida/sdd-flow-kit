# Version control and collaboration

- Keep changes small, coherent, and reviewable. Separate behavior changes from mechanical cleanup when practical.
- Make atomic commits with imperative messages that explain intent. Do not commit generated noise unrelated to the change.
- Use short-lived branches and integrate frequently. Require review and passing checks on protected branches.
- Review behavior, tests, security, migration risk, and rollback, not formatting alone.
- Resolve conflicts by understanding both changes and rerunning affected checks. Never choose a side blindly.
- Prevent secrets with ignore rules, local scanning, and server-side protection. If a secret enters history, revoke it before cleanup.
- Never rewrite shared history without explicit coordination. Prefer revert for published changes.
- Tag releases from reproducible, reviewed commits. Record user-visible changes and known migration steps.

These rules are universal. Platform packages own contract, schema, application, and deployment compatibility details.
