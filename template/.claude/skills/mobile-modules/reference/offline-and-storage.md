# Offline and storage

## Principle

Offline is **opt-in** (a switch, off by default) and **read-only**. SQLite and private files are the **durable source** of the offline package; Query's cache is not. The package is small and explicit, lives in the app's **private area**, is **namespaced per account**, expires by a **server-provided `validUntil`** and is erased on logout and account switch.

## Why

Cached data has expiry but no domain migration, no per-account separation, no transactional removal of revoked items and no file policy. A QR pass that still opens after the enrollment is revoked, or data that survives logout on a shared phone, is a privacy and fraud failure. Writing offline (an outbox) multiplies the problem, so this version does not.

## What the package contains

| Always, after the opt-in | Only by individual selection | Never |
|---|---|---|
| active enrollment pass and QR, name, date, time, place, instructions, minimal metadata | documents and certificates | chat, networking, gallery, third-party data, participant lists |

## Rules

- **Switch off by default** (MM-08.1). Before downloading, show the **estimated space** (MM-08.2).
- **Essential package** downloads after the opt-in; documents and certificates need a choice per item (MM-08.3).
- **Private area only:** SQLite plus private files, excluded from OS backup and device migration, with **a database or key per account** (MM-08.4). QR images, WAL files, temporary files and documents follow the same cleanup.
- **Never persist forbidden content** (MM-08.5). Any attempt to store chat, networking, gallery or third-party data fails.
- **`validUntil` comes from the API.** The app never computes it. After it passes, the content is blocked **even without network** (MM-08.6).
- **Logout and account switch erase** the package, the keys and the private files (MM-08.7).
- **Sync removes revoked items** in one transaction; push may hint at a sync but never proves revocation (MM-08.8).
- **No outbox, no offline writes.** **Check-in offline does not exist**: without network it fails closed with an explanation (MM-08.9). Offline check-in needs its own design with anti-fraud, idempotency and reconciliation.
- **No automatic export** of QR or protected documents to Photos or Downloads (MM-08.10).
- **The UI shows what is available offline** and offers **manual removal** at any time (MM-08.11).
- **Migrations** of the local database are additive and compatible with an OTA rollback (see [`testing-and-release.md`](testing-and-release.md)).

## Example

```ts
// enrollments/data-access/offline-pass.store.ts
export async function savePass(accountId: string, pass: OfflinePass) {
  const db = await openAccountDb(accountId);            // one database per account
  await db.runAsync(
    'INSERT OR REPLACE INTO offline_pass (id, payload, valid_until) VALUES (?, ?, ?)',
    [pass.id, JSON.stringify(pass.payload), pass.validUntil], // validUntil from the API
  );
}

export async function readPass(accountId: string, id: string, now: Date) {
  const row = await (await openAccountDb(accountId)).getFirstAsync<Row>(
    'SELECT payload, valid_until FROM offline_pass WHERE id = ?', [id]);
  if (!row || new Date(row.valid_until) <= now) return { status: 'blocked' as const }; // works without network
  return { status: 'available' as const, pass: JSON.parse(row.payload) };
}

export async function wipeAccount(accountId: string) {  // logout and account switch
  await deleteAccountDb(accountId);
  await removePrivateFilesFor(accountId);
}
```

## Checklist

- MM-08.1 offline is off by default and enabled by a switch;
- MM-08.2 the space estimate shows before the download;
- MM-08.3 only the essential package is automatic; documents by selection;
- MM-08.4 private area, per-account namespace, outside backup;
- MM-08.5 chat, networking, gallery and third-party data are never persisted;
- MM-08.6 `validUntil` from the API blocks content without network;
- MM-08.7 logout and account switch erase everything;
- MM-08.8 sync removes revoked items transactionally;
- MM-08.9 no outbox and check-in without network fails closed;
- MM-08.10 no automatic export to a public area;
- MM-08.11 the UI indicates and allows manual removal.

## Cross-links

- Secure storage of credentials: [`security.md`](security.md).
- Query as online cache only: [`data-and-state.md`](data-and-state.md).
- The offline cases as a test set: [`testing-and-release.md`](testing-and-release.md).

## Sources

- [TanStack Query persistence](https://tanstack.com/query/v5/docs/framework/react/plugins/persistQueryClient)
- [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)
- [Expo FileSystem](https://docs.expo.dev/versions/latest/sdk/filesystem/)
- [Android Auto Backup](https://developer.android.com/identity/data/autobackup)
- Decision: opt-in, read-only, no outbox; offline check-in needs its own design.
