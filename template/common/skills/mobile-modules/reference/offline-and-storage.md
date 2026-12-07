# Offline and storage

## Principle

**Offline is a product decision**, written in the spec: which resource, which fields, for whom, for how long. Without that decision the app is **online**, keeps Query's cache for a faster start and shows an offline state with what still works. When the spec does decide for offline, the data has an **explicit, minimal list**, lives in the app's **private area**, is **namespaced per account**, expires by a **date issued by the API** when it can be revoked, and is erased at logout and account switch. **Writing offline** needs its own design; without it, a write without network fails closed.

## Why

Cached data has expiry but no migration, no per-account separation, no transactional removal of revoked items and no file policy. Content that still opens after access was revoked, or data that survives logout on a shared phone, is a privacy and security failure. Writes queued offline add conflicts, duplicates and reconciliation, which only a deliberate design can handle.

## Rules

- **Decided in the spec, minimal** (MM-08.1). The offline list names resources and fields. Nothing is stored "because the cache had it". Personal data of **other people** is not stored offline unless the spec records why.
- **Durable store owned by the resource** (MM-08.2). SQLite and files, written and read by the `data-access` of the resource, through the `local-database` and file drivers. Query's persister is not the offline store.
- **Private area only** (MM-08.3): excluded from OS backup and device migration, with **a database or namespace per account**. Images, WAL files, temporary files and documents follow the same cleanup.
- **Expiry from the API** (MM-08.4). When offline content can be revoked or must expire, the API issues the date (`expiresAt`); the app never computes it. After it passes, the content is blocked **even without network**.
- **Logout and account switch erase** the account's data, keys and files (MM-08.5). The logout is composed in a `feature` (it touches several scopes).
- **Sync applies removals in one transaction** (MM-08.6). Push may hint at a sync; it never proves a revocation.
- **Offline writes have their own design or do not exist** (MM-08.7). The design names: an outbox per account, an idempotency key per operation, the conflict rule decided by the API, a visible pending state and what happens to pending items at logout. Without it, the action is disabled or fails closed with an explanation.
- **User control** (MM-08.8): the UI shows what is available offline, the size before a large download, progress, cancel/retry, the last successful sync and manual removal. A partial file is never labelled ready; background sync does not block valid saved content.
- **No automatic export** of protected content to Photos, Downloads or other public areas (MM-08.9).
- **Local database migrations** are additive, so an OTA rollback still opens the database (MM-09.7).

## Example

```ts
// enrollments/data-access/offline-lessons.store.ts
export async function readOfflineLessons(db: LocalDatabase, enrollmentId: number, now: Date) {
  const rows = await db.all<Row>('SELECT payload, expires_at FROM offline_lessons WHERE enrollment_id = ?', [enrollmentId]);
  if (rows.length === 0) return { status: 'missing' as const };
  if (rows.some((r) => new Date(r.expires_at) <= now)) return { status: 'expired' as const };   // works without network
  return { status: 'available' as const, lessons: rows.map((r) => JSON.parse(r.payload) as Lesson) };
}
```

```ts
// shared/platform/local-database/local-database.ts   (driver: device terms, no domain)
export interface LocalDatabase {
  all<T>(sql: string, params: unknown[]): Promise<T[]>;
  transaction(work: (tx: LocalTransaction) => Promise<void>): Promise<void>;
  removeNamespace(accountId: string): Promise<void>;     // deletes the account's database and private files
}
```

## Checklist

- MM-08.1 offline data is decided in the spec, minimal, without other people's personal data;
- MM-08.2 the durable store is owned by the resource's `data-access`, not the Query persister;
- MM-08.3 private area, per-account namespace, outside backup;
- MM-08.4 expiry issued by the API blocks content without network;
- MM-08.5 logout and account switch erase everything of the account;
- MM-08.6 sync removes revoked items transactionally;
- MM-08.7 offline writes exist only with their own design; otherwise they fail closed;
- MM-08.8 the UI indicates, sizes and allows manual removal;
- MM-08.9 no automatic export to a public area.

## Sources

- [TanStack Query persistence](https://tanstack.com/query/v5/docs/framework/react/plugins/persistQueryClient)
- [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)
- [Expo FileSystem](https://docs.expo.dev/versions/latest/sdk/filesystem/)
- [Android Auto Backup](https://developer.android.com/identity/data/autobackup)
- [Android: build an offline-first app](https://developer.android.com/topic/architecture/data-layer/offline-first)
