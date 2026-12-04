# Backend review checklist

Levels: **S** static, **U** unit, **I** integration, **O** operational.

| ID | Observable condition | Level |
|---|---|---|
| BM-001 | Controllers validate transport input and delegate; services own rules; repositories own persistence. | S, U |
| BM-002 | Every resource access enforces subject, action, resource, and tenant authorization. | U, I |
| BM-003 | Queries are parameterized, bounded, paginated, and select only required fields. | S, I |
| BM-004 | Cross-owner writes use explicit stages, idempotency, and outbox when delivery cannot be lost. | I, O |
| BM-005 | Logs and audit events are access-controlled, minimized, redacted, and retention-bound. | S, I |
| BM-006 | Secrets are external, validated at startup, rotated, and absent from output. | S, I |
| BM-007 | Cache, queues, retries, and schedules have ownership, limits, idempotency, and failure monitoring. | I, O |
| BM-008 | Schema and API changes are backward compatible with tested migration and rollback. | I, O |
| BM-009 | Health, metrics, traces, and structured logs expose failures without personal data. | I, O |
| BM-010 | Dependencies are pinned, reviewed, scanned, and updated through controlled releases. | S, O |
