# Mobile versioning and releases

- Assume installed clients remain active for months. Keep APIs backward compatible and define a minimum supported version.
- Version local schemas and test migration from every supported release. Preserve account isolation during migration.
- Native capability or runtime changes ship through stores. OTA updates must match the installed runtime version.
- Use signed artifacts, staged store rollout, crash monitoring, and tested rollback or update rollback.
- Keep store privacy declarations, SDK inventory, permissions, and release notes synchronized with the binary.
- Deprecate deep links, push payloads, and API fields only after supported clients stop using them.
