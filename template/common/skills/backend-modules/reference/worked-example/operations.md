# Example: operations

Enrollment creation uses a natural idempotency key. A required notification is emitted through an outbox after commit; the worker accepts identifiers only, retries with limits, and exposes queue lag and failures. Schema rollout follows expand, migrate, verify, contract with rollback criteria. See [`../cache-and-queues.md`](../cache-and-queues.md) and [`../versioning-and-releases.md`](../versioning-and-releases.md).
