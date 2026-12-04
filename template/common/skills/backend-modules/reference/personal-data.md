# Personal data, retention, and audit

## Data inventory

For each personal or sensitive field, record its purpose, lawful basis or consent, owner, readers, processors, storage locations, retention trigger, and deletion or anonymization action. Collect only what the use case requires. Encryption does not justify collection.

## Lifecycle decisions

Choose per dataset:

- delete when the purpose and legal duty end;
- anonymize only when re-identification is not reasonably possible;
- retain minimal state when a business invariant needs proof;
- retain for a documented legal period;
- apply a scoped legal hold with owner, reason, review date, and release procedure.

“Permanent” is not a default. Background copies, caches, queues, exports, backups, analytics, and search indexes must follow a documented lifecycle. Restoration procedures must not silently resurrect deleted active data.

## Audit

Audit sensitive changes with the minimum useful event: actor, action, target, time, result, reason or correlation identifier, and changed field names when needed. Do not record complete request/response or before/after snapshots by default. Audit stores are append-protected, access-controlled, integrity-monitored, retention-bound, and included in data-rights analysis. Redact secrets, tokens, credentials, health details, and unrelated personal values.

## Access and deletion

Authorize reads and exports by resource and tenant. Select only fields required by the caller. Implement access, correction, export, deletion, and restriction across the primary store and processors. If law requires an audit record to remain, minimize or pseudonymize the subject link and document the decision.

## Verification

- Static: inventory and schema annotations match outputs and logs.
- Integration: deletion reaches owned stores, caches, queues, and exports.
- Security: unauthorized audit access fails and redaction survives error paths.
- Operational: retention jobs report counts, failures, legal holds, and overdue records.

See BM-002, BM-005, BM-006, and BM-009 in [`review-checklist.md`](review-checklist.md).
