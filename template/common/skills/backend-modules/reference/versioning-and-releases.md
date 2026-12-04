# Backend versioning and releases

- Evolve HTTP contracts and events compatibly; add before removing, publish deprecation dates, and test old consumers.
- Use expand, migrate, verify, and contract for schema changes. Back up data and test forward and rollback procedures.
- Make migrations resumable and observable. Never couple rollback to destructive data loss.
- Version public behavior, not internal folders. Use semantic versioning when publishing a reusable package.
- Release behind health checks and staged rollout. Monitor errors, latency, saturation, queue lag, and migration progress.
- Keep a tested rollback or roll-forward plan. A release that changes data must state which option remains safe.
