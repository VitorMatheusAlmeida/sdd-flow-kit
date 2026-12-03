# Security

## Principle

The app is a **public client**: it holds no secret that matters and can be inspected. Every rule here is mapped to a **threat, an asset and an OWASP MASVS control** (with the MASWE weakness and the MASTG test where one exists), so it is a requirement, never a preference. Security items are never downgraded in review.

## Why

A phone is lost, shared, backed up, rooted and shoulder-surfed. A token in a log, a QR in a screenshot or a deep link that grants access is a vulnerability the server cannot see. The standard gives each rule a name and a test.

## Rules and traceability

| Rule | Asset | Threat | MASVS area | Test |
|---|---|---|---|---|
| Sign-in uses Authorization Code + **PKCE** in the **system browser**, never a WebView (MM-07.6) | account | credential theft, code interception | AUTH, NETWORK | intercept redirect; check no WebView |
| Access token **short-lived, in memory**; refresh token in **Keychain/Keystore** through SecureStore (MM-07.4) | session | token theft from storage or backup | STORAGE | inspect app data and backup |
| Biometrics **unlock a local key**; they do not authenticate to the backend (MM-07.9) | local secret | bypass by replaying a flag | AUTH | try to reuse the unlock result |
| Private database and files **per account**, **outside backup and device migration** (MM-08.4) | offline package | data on another device or account | STORAGE | restore a backup, switch account |
| **HTTPS with default validation.** No certificate pinning unless a documented threat justifies it, with backup pins and a tested rotation (MM-07.8) | traffic | interception; self-inflicted outage | NETWORK | proxy with an untrusted CA |
| **No tokens, QR, personal data, chat or push tokens** in logs, analytics or crash reports (MM-07.5) | personal data | leak through telemetry | PRIVACY, STORAGE | inspect log and crash payloads |
| **App switcher and screenshots** of protected screens are evaluated; no protected data in crash screenshots or replay (MM-07.10) | on-screen data | shoulder-surfing, capture | PLATFORM, PRIVACY | open the task switcher |
| Push is **generic text + opaque id** (MM-09.2) | content | lock-screen disclosure | PRIVACY | read the payload |
| **Deep links** verified, allowlisted, authorised after opening (MM-04.4 to MM-04.6) | resources | link hijack, forged ids | PLATFORM | claim the scheme in another app; forge an id |
| **QR is hostile input**: length, format, version, signature checked; the API authorises (MM-07.7) | check-in | forged or replayed code | CODE | fuzz the payload |
| Release builds: debugging off, no secrets in the bundle or config | build | reverse engineering | RESILIENCE | inspect the artefact |

## Detail

- **OAuth for native apps:** use the system browser tab and PKCE; register verified redirect links, not only a custom scheme.
- **Refresh:** single-flight; rotate the refresh token if the API supports it; on reuse detection, force sign-in.
- **Backup:** mark private stores as excluded in the app config for both platforms. Verify by restoring a backup on a clean device.
- **Logging:** a redaction layer sits in front of every logger and crash reporter. Allowed telemetry: build and runtime version, OS and device model, error codes, durations, database and migration state, online state, technical step. Forbidden: tokens, QR, names, chat, enrollment content, request or response bodies, URLs with parameters, push tokens, private screenshots, database content. **Session replay and crash screenshots stay disabled in private areas.**
- **Observability vendor:** needs client-side and server-side scrubbing, a known retention period, region, sub-processors and a deletion path before adoption.
- **Dependencies:** audit installed packages; prefer first-party Expo modules over third-party native code when equal.

## Example

```ts
// shared/util/redact.ts
const FORBIDDEN = /(authorization|token|qr|password|secret)/i;
export const redact = (obj: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, FORBIDDEN.test(k) ? '[redacted]' : v]));
```

## Checklist

- MM-07.4 refresh token in secure storage, access token in memory;
- MM-07.5 no tokens, QR or personal data in logs, analytics or crash reports;
- MM-07.6 OAuth with PKCE in the system browser;
- MM-07.7 QR and link input is validated as hostile;
- MM-07.8 no pinning without a documented threat and a tested rotation;
- MM-07.9 biometrics only unlock a local key;
- MM-07.10 app switcher and screenshots evaluated;
- MM-09.2 push payload is generic.

## Cross-links

- API-side security: `../../modulos-backend/`.
- Web security: `../../frontend-modules/reference/security.md`.
- Storage rules: [`offline-and-storage.md`](offline-and-storage.md).
- Device input: [`device-capabilities.md`](device-capabilities.md).

## Sources

- [OWASP MASVS](https://mas.owasp.org/MASVS/)
- [RFC 8252, OAuth for native apps](https://datatracker.ietf.org/doc/html/rfc8252)
- [RFC 9700, OAuth 2.0 security BCP](https://datatracker.ietf.org/doc/html/rfc9700)
- [Android Keystore](https://developer.android.com/privacy-and-security/keystore)
- [Apple Keychain data protection](https://support.apple.com/guide/security/keychain-data-protection-secb0694df1a/web)
- [Apple guidance on certificate pinning](https://developer.apple.com/news/?id=g9ejcf8y)
- [Sentry, sensitive data (React Native)](https://docs.sentry.io/platforms/react-native/guides/expo/data-management/sensitive-data/)
- [Firebase Crashlytics customisation](https://firebase.google.com/docs/crashlytics/customize-crash-reports)
