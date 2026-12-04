# Architecture Decision Records

Use an ADR for a decision that changes system boundaries, data ownership, contracts, security posture, infrastructure, persistence, operational responsibility, or a constraint that future work must respect.

## Workflow

1. Copy `0000-template.md` to `NNNN-short-kebab-title.md` using the next sequential number.
2. Open it as `Proposed` before implementation and link the specification or issue.
3. Compare viable options against explicit decision drivers.
4. Review security, privacy, migration, compatibility, observability, and rollback.
5. Set the status to `Accepted` when the responsible reviewers approve it.
6. Never rewrite an accepted decision to hide history. Add a new ADR and mark the old one `Superseded by ADR-NNNN`.

## Status values

- `Proposed`: under discussion and not authoritative.
- `Accepted`: current project decision.
- `Deprecated`: retained for history but should not guide new work.
- `Superseded by ADR-NNNN`: replaced by a later decision.
- `Rejected`: considered and intentionally not selected.

ADRs explain why a durable choice exists. Specifications define behavior, and implementation documentation explains how the current code works.
