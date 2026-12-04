# Example: data and security

Every enrollment query includes tenant and resource authorization, uses bounded selection, and returns no secret or unrelated personal field. Audit records contain actor, action, target, time, and changed field names rather than complete before/after payloads. Retention and deletion are explicit. See [`../security.md`](../security.md), [`../personal-data.md`](../personal-data.md), and [`../prisma-modeling.md`](../prisma-modeling.md).
