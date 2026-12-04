# Frontend versioning and releases

- Generate and diff API clients. Keep the UI compatible through the backend deprecation window.
- Treat routes, persisted browser state, analytics events, and shared component APIs as versioned contracts.
- Migrate browser storage by schema version; clear unreadable or account-bound data safely.
- Test production builds, accessibility, security headers, performance budgets, and critical journeys before release.
- Use staged rollout and feature flags with an owner and removal date. Monitor client errors and web vitals.
- Roll back static assets and configuration together; avoid releases that require an irreversible backend change first.
