# Device capabilities

## Principle

Camera, notifications, connectivity, secure storage, local database, files and biometrics are reached through **drivers in `shared/platform`** that know no domain. A permission is **asked in the context of the action**, each of its states is a **journey state**, and the app works without optional permissions. Capabilities are proven on **real devices in release builds**.

## Why

Permissions and hardware behave differently on iOS and Android, and differently in debug and release. Code that calls a native module from a screen cannot be tested, replaced or kept consistent. A permission asked on launch trains users to refuse.

## Permissions

States the journey handles: **not asked, granted, denied, restricted or unavailable, and back from system Settings**.

- Ask **after** the user taps the action that needs it, with a short reason shown first (MM-07.1).
- **Denied:** explain what is lost, offer an alternative path and a link to system Settings. Never re-ask in a loop (MM-07.3).
- **Restricted or unavailable** (parental controls, no camera, simulator) is a state with its own message.
- On return from Settings, read the state again before continuing.
- A system permission controls device access only; it is not consent for processing data.

## Camera and scanned codes

- `expo-camera` reads codes; a third-party camera library enters only for a need it does not cover (frame processing, for instance), with the reason written down.
- The scanned value is **hostile input**: bounded length, checked format, the same allowlist as links; a signature is verified when the code carries one. **The device never decides authorisation**; it sends the value to the API or opens an allowlisted route that the API authorises (MM-07.7).
- The camera reports the same code many times per second: the journey accepts **one** read and ignores the rest until it resets.
- Offer a **non-camera alternative** and an announced result. Stop the camera when the screen loses focus; never store frames.

## Push notifications

- **Opt-in:** the app works without the permission (MM-09.1).
- The device token belongs to **installation and account**: register after sign-in, **remove at logout** (MM-09.3).
- Payload: **generic text plus an opaque identifier**. The app fetches the content with the session (MM-09.2).
- A push hints at a change; it never proves delivery, revocation or sync.
- APNs and FCM sit underneath and fail independently: test both.

## Connectivity

Read through `shared/platform/connectivity`. It informs retry, banners and the offline state. It never decides authorisation nor the validity of offline content (that is the API's `expiresAt`).

## Drivers

```text
shared/platform/camera/            code-scanner.ts (interface) + implementation
shared/platform/notifications/     notifications.ts
shared/platform/secure-storage/    secure-storage.ts
shared/platform/local-database/    local-database.ts
shared/platform/connectivity/      connectivity.ts
```

A `feature` or `data-access` depends on the driver's **interface**; tests pass a fake of the same interface. A driver imports no scope and no HTTP client (MM-02.6), and `ui` never touches a native module (MM-07.2).

## Example

```ts
// shared/platform/secure-storage/secure-storage.ts
import * as SecureStore from 'expo-secure-store';

export interface SecureStorage {
  read(key: string): Promise<string | null>;
  write(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export const secureStorage: SecureStorage = {
  read: (key) => SecureStore.getItemAsync(key),
  write: (key, value) => SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }),
  remove: (key) => SecureStore.deleteItemAsync(key),
};
```

## Checklist

- MM-07.1 permission is asked in the context of the action;
- MM-07.2 native APIs are called only through `shared/platform` drivers;
- MM-07.3 every permission state, including the return from Settings, is a journey state;
- MM-07.7 scanned values and links are validated as hostile and authorised by the API;
- MM-09.1 push is opt-in and the app works without it;
- MM-09.2 the push payload is generic with an opaque id;
- MM-09.3 the device token is removed at logout;
- MM-02.6 drivers know no domain.

## Sources

- [Android permissions: explaining access](https://developer.android.com/training/permissions/explaining-access)
- [Android notification runtime permission](https://developer.android.com/develop/ui/compose/notifications/notification-permission)
- [Expo Camera](https://docs.expo.dev/versions/latest/sdk/camera/)
- [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [FCM token management](https://firebase.google.com/docs/cloud-messaging/manage-tokens)
