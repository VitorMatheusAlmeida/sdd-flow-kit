# Privacy and browser storage

- Inventory every personal-data field, storage location, cache, telemetry event, and third party. Record purpose, lawful basis or consent, retention, recipients, and deletion behavior.
- Prefer memory. Use cookies only with appropriate `Secure`, `HttpOnly`, and `SameSite` policy. Do not store bearer tokens or sensitive personal data in script-readable persistent storage.
- Namespace account-bound caches and storage. On logout or account switch, cancel requests, clear in-memory and persisted caches, reset analytics identity, and remove service-worker or offline data belonging to the prior account.
- Minimize telemetry fields, redact URLs and errors, honor consent before optional collection, and prevent replay tools from capturing sensitive inputs.
- Review third-party scripts, tags, pixels, and SDKs before loading. Pin or self-host where appropriate, constrain with CSP, and remove access when the purpose ends.
- Implement retention and deletion across browser storage, telemetry, support tooling, and processors. Test the lifecycle, not only the initial write.

Rules: FM-002, FM-004, FM-007, and FM-010.
