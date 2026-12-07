# Frontend review checklist

Levels: **S** static, **C** component, **I** integration, **E** end-to-end, **O** production observation.

| ID | Observable condition | Level |
|---|---|---|
| FM-001 | A file satisfies both its scope and type import rules; the stricter rule wins. | S |
| FM-002 | Server data has one cache owner and account changes clear account-bound state. | I, E |
| FM-003 | Business authorization remains server-side; UI permission state is advisory. | S, E |
| FM-004 | User-controlled HTML, URLs, redirects, and messages are escaped or allowlisted. | S, C, E |
| FM-005 | Keyboard, focus, labels, contrast, zoom, and status announcements meet WCAG 2.2 AA. | C, E |
| FM-006 | Loading, empty, failure, retry, and offline states are observable and tested. | C, E |
| FM-007 | Browser storage, telemetry, and third parties follow minimization, consent, and deletion rules. | S, I |
| FM-008 | Production bundles meet recorded performance budgets measured with field or lab data. | O |
| FM-009 | API and route changes are compatible and release rollback is tested. | I, E |
| FM-010 | Dependencies and client-exposed configuration are reviewed for supply-chain and secret risk. | S |
| FM-011 | Navigation and each critical journey have a cognitive walkthrough and realistic task test, with per-task completion, time, error, recovery and abandonment. | E |
