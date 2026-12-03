# Device capabilities

## Principle

Camera, notifications, connectivity, secure storage and private files are reached through **adapters in `shared/platform`** that know no domain. A permission is **asked in the context of the action**, every state of it is a **journey state**, and the app works without optional permissions. Capabilities are proven on **real devices in release builds**.

## Why

Permissions and hardware behave differently on iOS and Android, and differently in debug and release. Code that calls a native module from a screen cannot be tested, replaced or kept consistent. A permission asked on launch trains users to refuse.

## Permissions

States the journey must handle: **not asked, granted, denied, restricted or unavailable, and returned from system Settings**.

- Ask **after** the user taps the action that needs it (scan, enable reminders), with a short reason shown first (MM-07.1).
- **Denied:** explain what is lost and offer the alternative (type the code instead of scanning) and a link to system Settings. Do not re-ask in a loop (MM-07.3).
- **Restricted or unavailable** (parental controls, no camera, simulator) is a state with its own message.
- On return from Settings, re-read the state before continuing.
- A system permission is **not a legal basis** for processing data; it only controls device access.

## Camera and QR

- QR scanning uses **VisionCamera** with the platform scanners: Object Output on iOS and the Barcode Scanner with Google ML Kit on Android, in files split by platform. Exclude the scanner's autolinking on iOS where the Android-only module would be linked. `expo-camera` is the documented alternative (see [`stack-and-provenance.md`](stack-and-provenance.md)).
- The scanned value is **hostile input**: limit length, check format and version, verify signature or issuer when the QR carries one. **The device never decides authorisation**; it sends the value to the API (MM-07.7).
- Provide a **non-camera alternative** and an accessible way to confirm a read (see [`components-accessibility-and-performance.md`](components-accessibility-and-performance.md)).
- Stop the camera when the screen loses focus. Do not store frames.

## Push notifications

- **Opt-in:** the app works without the permission (MM-09.1).
- The push token belongs to **installation and account**. Register after sign-in, **delete at logout** (MM-09.3).
- Payload is **generic text plus an opaque identifier**. The app fetches the content with the authenticated session (MM-09.2).
- A push does **not** prove delivery, revocation or sync; it hints at them.
- APNs and FCM are underneath the Expo API and still fail independently: test both.

## Connectivity

Read through `shared/platform/connectivity`. It informs retry, banners and the offline state. It never decides authorisation or the validity of offline content (that is `validUntil`).

## Adapters

```text
shared/platform/camera/            scanner.ts (interface) + scanner.ios.ts + scanner.android.ts
shared/platform/notifications/     push.ts
shared/platform/secure-storage/    secure-storage.ts
shared/platform/private-files/     private-files.ts
shared/platform/connectivity/      connectivity.ts
```

A `feature` depends on an **interface** and receives the adapter by injection, so the journey is testable with a fake. An adapter imports no scope (MM-02.6), and the UI never imports a native module (MM-07.2).

## Example

```ts
// shared/platform/camera/scanner.ts
export interface QrScanner {
  permission(): Promise<'granted' | 'denied' | 'restricted' | 'undetermined'>;
  request(): Promise<'granted' | 'denied' | 'restricted'>;
}

// enrollments/feature-check-in/use-check-in.ts
export function useCheckIn(scanner: QrScanner, api: CheckInApi) {
  // permission state is part of the journey; the QR value goes to the API as-is, after a shape check
}
```

## Checklist

- MM-07.1 permission is asked in the context of the action;
- MM-07.2 device APIs are called only through `shared/platform` adapters;
- MM-07.3 every permission state, including Settings return, has a journey state;
- MM-07.7 QR and link input is validated as hostile;
- MM-09.1 push is opt-in and the app works without it;
- MM-09.2 push payload is generic with an opaque id;
- MM-09.3 the push token is removed at logout;
- MM-02.6 adapters know no domain.

## Cross-links

- Hostile input and token handling: [`security.md`](security.md).
- Real-device and release testing: [`testing-and-release.md`](testing-and-release.md).
- Routes opened from a push: [`navigation-and-deep-links.md`](navigation-and-deep-links.md).

## Sources

- [Android permissions: explaining access](https://developer.android.com/training/permissions/explaining-access)
- [VisionCamera](https://visioncamera.margelo.com/docs)
- [Barcode Scanner vs Object Output](https://visioncamera.margelo.com/docs/barcode-scanner-vs-object-output)
- [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [FCM token management](https://firebase.google.com/docs/cloud-messaging/manage-tokens)
- [Expo push overview](https://docs.expo.dev/push-notifications/overview/)
