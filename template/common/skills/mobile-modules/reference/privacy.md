# Mobile privacy

- Maintain a data and SDK inventory: field, purpose, consent or other basis, destination, retention, deletion, platform identifier, and store declaration.
- Request consent before optional analytics, advertising, tracking, contacts, photos, location, microphone, or camera use. Denial must leave a usable alternative where possible.
- Avoid stable identifiers unless required. Never repurpose advertising, installation, device, or account identifiers silently.
- Minimize push payloads and telemetry. Redact screens, logs, crashes, and network breadcrumbs; disable sensitive session replay.
- Isolate local data by account and erase it on logout, account removal, expiry, or remote revocation. Include backups, files, databases, caches, and queued work.
- Reconcile App Store privacy details and Google Play Data safety declarations with actual binaries and SDK behavior every release.
- Support access, correction, export, and deletion through documented backend and device cleanup flows.

Rules: MM-03, MM-05, MM-07, MM-09, and MM-10.
