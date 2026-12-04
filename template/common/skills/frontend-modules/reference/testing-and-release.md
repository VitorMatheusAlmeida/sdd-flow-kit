# Frontend testing and release

Use the cheapest test that proves the rule: pure unit tests for transforms, component tests for states and accessibility, integration tests for transport/cache/storage, and E2E for critical journeys and account switching. Test production builds with security headers and realistic latency. Record bundle and Web Vitals budgets. Release progressively, monitor client errors and regressions, and keep a tested rollback. Generated API clients and browser-storage migrations are release artifacts and must be reviewed.
