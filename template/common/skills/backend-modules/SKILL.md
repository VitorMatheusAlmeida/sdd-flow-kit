---
name: backend-modules
description: Apply scalable NestJS and Prisma backend boundaries, authorization, persistence, privacy, operations, testing, and release practices when creating or reviewing server modules.
---

# Backend modules

Use this skill for NestJS and Prisma server applications. It depends only on `clean-code` for universal code-level quality.

## Scope and exclusions

Use it for module ownership, HTTP contracts, authorization, persistence, transactions, migrations, caching, queues, observability, personal data, and operations. Do not use it for browser or device architecture. Do not force the preferred physical layout over a valid repository ADR.

## Precedence and adoption

Apply law and security obligations, explicit requirements, repository ADRs, this package, then local conventions. A valid ADR overrides structural preferences unless it creates an evidenced security or legal failure. In legacy code, fix authorization, tenant isolation, secrets, data loss, and migration risks first; keep unrelated restructuring out of scope.

Identifiers are English. Product and API text follow repository policy. Comments follow the team policy.

## Architecture baseline

- Give each table, cache entry, queue, event, and contract one accountable owner.
- Keep transport validation, business decisions, and persistence access separate and testable. `Controller → Service → Repository` is the default, not an excuse to ignore a valid ADR.
- Keep the dependency graph acyclic. Cross-owner reads use narrow contracts; writes use explicit commands or post-commit events.
- Keep one database transaction within one aggregate owner. For multi-owner workflows, define stages, idempotency, compensation, and an outbox when delivery cannot be lost.
- Authorize every resource access by subject, action, resource, and tenant. Filter lists at the query, not after loading.
- Parameterize queries, bound input and output, paginate, and select only required fields.
- Wrap third parties only for policy, normalization, security, or substitution. Reject pass-through wrappers.
- Run a deletion-first pass on every touched area: remove unused files, packages, scripts and duplicate mechanisms; a retained exception needs a current consumer and owner.
- Do not add a generic `common` layer. Domain rules live with their owning module; cross-cutting infrastructure lives in a typed `core/` capability only after two current consumers or an explicit framework boundary need it.
- A validator or generator that does not run in the existing test/CI routine is not a control. Do not add manual-only checks or local commands that merely repeat the workflow.

## Data, privacy, and operations

Classify personal data and document purpose, access, retention, deletion, and processors. Audit only necessary fields, restrict audit access, and never default to full snapshots or permanent retention. Choose deletion, anonymization, state retention, minimum legal retention, or legal hold explicitly.

Validate configuration at startup. Keep secrets outside source and logs. Make retries bounded and safe, jobs idempotent, caches owner-invalidated, migrations resumable, and releases observable. Correlate structured redacted logs with metrics and traces; monitor errors, latency, saturation, queue lag, and migration progress.

## Review workflow

1. Read requirements, threat model, data classification, ADRs, schema, contracts, and operational objectives.
2. Trace requests through authentication, authorization, validation, persistence, side effects, and output.
3. Apply [`reference/review-checklist.md`](reference/review-checklist.md).
4. Report `location | BM-* rule | evidence | impact | minimum fix | validation`.

## Reference map

- Architecture and ownership: [`reference/module-anatomy.md`](reference/module-anatomy.md), [`reference/submodules.md`](reference/submodules.md), [`reference/table-ownership.md`](reference/table-ownership.md)
- Writes and operations: [`reference/cross-module-writes.md`](reference/cross-module-writes.md), [`reference/operation-vocabulary-and-order.md`](reference/operation-vocabulary-and-order.md)
- Prisma and queries: [`reference/prisma-modeling.md`](reference/prisma-modeling.md), [`reference/queries.md`](reference/queries.md)
- Security and privacy: [`reference/security.md`](reference/security.md), [`reference/personal-data.md`](reference/personal-data.md)
- Cache and queues: [`reference/cache-and-queues.md`](reference/cache-and-queues.md)
- Verification: [`reference/review-checklist.md`](reference/review-checklist.md)
- Releases: [`reference/versioning-and-releases.md`](reference/versioning-and-releases.md)
- Indexed example: [`reference/worked-example/README.md`](reference/worked-example/README.md)
- Universal code quality: [`../clean-code/SKILL.md`](../clean-code/SKILL.md)
