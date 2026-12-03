# Security

## Principle

The app is a **public client**: it holds no secret that matters and can be inspected. Every rule here names an **asset, a threat and an OWASP MASVS area**, so it is a requirement, never a preference. Security items are never downgraded in review.

## Why

A phone is lost, shared, backed up, rooted and looked over. A token in a log, private data in a backup or a deep link that grants access is a vulnerability the server cannot see.

## Rules and traceability

| Rule | Asset | Threat | MASVS | Test |
|---|---|---|---|---|
| **No token where JavaScript persists it or reads it back from storage:** refresh token only in Keychain/Keystore (SecureStore, this-device-only); access token short-lived and only in memory; never in AsyncStorage, files, the query cache or logs (MM-07.4) | session | theft from storage, backup or logs | STORAGE | inspect app data, backup and logs |
| External sign-in uses Authorization Code + **PKCE** in the **system browser**, never a WebView (MM-07.6) | account | credential theft, code interception | AUTH, NETWORK | intercept the redirect; check no WebView |
| Biometrics **unlock a local key**; they do not authenticate to the API (MM-07.9) | local secret | replaying a "passed" flag | AUTH | try to reuse the unlock result |
| Private data **per account** and **outside backup and device migration** (MM-08.3) | offline data | data on another device or account | STORAGE | restore a backup; switch account |
| **HTTPS with default validation.** No certificate pinning unless a documented threat justifies it, with backup pins and a tested rotation (MM-07.8) | traffic | interception; self-inflicted outage | NETWORK | proxy with an untrusted CA |
| **Nothing sensitive in logs, analytics or crash reports:** tokens, personal data, scanned payloads, request or response bodies, URLs with parameters, device tokens (MM-07.5) | personal data | leak through telemetry | PRIVACY | inspect log and crash payloads |
| **App switcher and screenshots** of protected screens are evaluated; session replay off on private screens (MM-07.10) | on-screen data | capture, looking over | PLATFORM, PRIVACY | open the task switcher |
| Push is **generic text + opaque id** (MM-09.2) | content | lock-screen disclosure | PRIVACY | read the payload |
| **Links** verified, allowlisted, authorised after opening (MM-04.4 to MM-04.6) | resources | link hijack, forged ids | PLATFORM | claim the scheme in another app; forge an id |
| **Scanned values are hostile input**; the API authorises (MM-07.7) | resources | forged or replayed code | CODE | fuzz the payload |
| Release builds: debugging off, **no secret in the bundle or app config** (keys that must stay secret live on the API) (MM-07.11) | build | reverse engineering | RESILIENCE | inspect the artefact |

## Detail

- **Refresh:** single-flight; rotate the refresh token when the API rotates it; on reuse detection, force sign-in.
- **Backup:** mark private stores as excluded in the app config for both platforms; verify by restoring a backup on a clean device.
- **Logging:** a redaction layer sits in front of every logger and crash reporter, walking nested objects and arrays. Allowed: build and runtime version, OS and device model, error codes, durations, technical step, online state.
- **Dependencies:** audit installed packages; a first-party Expo module before third-party native code; a new package only by the criteria in `../../clean-code/reference/complexity-and-dependencies.md`.

## Example

```ts
// shared/util/redact.ts: recursive, by key
const FORBIDDEN = /(authorization|cookie|token|password|secret|email|phone|body|payload)/i;

export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, FORBIDDEN.test(k) ? '[redacted]' : redact(v)]));
  return value;
}
```

## Checklist

- MM-07.4 no token in persistent JavaScript storage: refresh token in Keychain/Keystore, access token in memory;
- MM-07.5 nothing sensitive in logs, analytics or crash reports;
- MM-07.6 external sign-in with PKCE in the system browser;
- MM-07.7 scanned values and links are validated as hostile;
- MM-07.8 no pinning without a documented threat and a tested rotation;
- MM-07.9 biometrics only unlock a local key;
- MM-07.10 app switcher and screenshots evaluated;
- MM-07.11 release builds have debugging off and no secret in the bundle or config.

## Sources

- [OWASP MASVS](https://mas.owasp.org/MASVS/)
- [RFC 8252, OAuth 2.0 for native apps](https://datatracker.ietf.org/doc/html/rfc8252)
- [RFC 9700, OAuth 2.0 security best current practice](https://datatracker.ietf.org/doc/html/rfc9700)
- [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [Android Keystore](https://developer.android.com/privacy-and-security/keystore)
- [Apple guidance on certificate pinning](https://developer.apple.com/news/?id=g9ejcf8y)
