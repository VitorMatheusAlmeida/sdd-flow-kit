# Data and state

## Principle

**TanStack Query owns server state**, with a **key factory in the `data-access` that owns the resource**. **Mutations live in `data-access`** and invalidate the owner's keys. A journey with behaviour has a **screen hook** (`use-<journey>.ts`, the view model) that is testable without rendering. Forms use **react-hook-form + Zod**. The session lives in memory and in secure storage, never in the query cache.

## Why

A home-made cache, or server data copied into `useState` or a global store, goes stale and diverges between screens. One owner per key means one place to invalidate. A view model keeps the screen component dumb and the logic testable.

## Rules

- **Server data is read through Query**, with the key factory of its owning `data-access`. Never `useState` or a global store for server data (MM-05.2).
- **One cache key per resource, one owner.** A feature composes data by calling several hooks, not by creating a key for another scope's resource (MM-05.1).
- **Mutations** are hooks in `data-access` that call the API and invalidate (or update) the owner's keys. The UI calls the hook; it does not know which keys change (MM-05.3).
- **The screen hook** holds the interaction state (current step, selection, optimistic marks) and composes the data hooks. The screen component renders what the hook returns (MM-05.4).
- **Forms:** schema with Zod for **format** and quick feedback; the payload leaves through a **tested pure function**. The schema mirrors the contract; it never invents a business rule (MM-05.5).
- **Query is not the offline database.** Its persister may keep read-only cache, but the offline package is owned by SQLite and private files (see [`offline-and-storage.md`](offline-and-storage.md)).
- **Session:** the access token is short-lived and kept **in memory**; the refresh token is in secure storage. **Refresh is single-flight**: concurrent 401 responses wait for one refresh. Tokens never enter the query cache or a persister (MM-05.6).
- **Connectivity** is read through the platform adapter and informs retry and the offline state; it never decides authorisation.
- **Do not optimise before measuring.** `memo`, `useMemo` and `useCallback` only when profiling in a release build shows the pain.

## Example

```ts
// enrollments/data-access/enrollments.keys.ts: the only owner of these keys
export const enrollmentKeys = {
  all: ['enrollments'] as const,
  detail: (id: string) => [...enrollmentKeys.all, 'detail', id] as const,
  pass: (id: string) => [...enrollmentKeys.detail(id), 'pass'] as const,
};
```

```ts
// enrollments/data-access/enrollments.queries.ts
export const useEnrollmentPass = (id: string) =>
  useQuery({ queryKey: enrollmentKeys.pass(id), queryFn: () => api.getPass(id) });

export const useCancelEnrollment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.cancelEnrollment(id),
    onSuccess: (_d, id) => qc.invalidateQueries({ queryKey: enrollmentKeys.detail(id) }),
  });
};
```

```ts
// enrollments/feature-pass/use-enrollment-pass.ts: the view model
export function useEnrollmentPassScreen(id: string) {
  const pass = useEnrollmentPass(id);
  const [expanded, setExpanded] = useState(false); // interaction state only
  return { pass, expanded, toggle: () => setExpanded((v) => !v) };
}
```

## Checklist

- MM-05.1 one owner per key, with a factory in its `data-access`;
- MM-05.2 no server data in `useState` or a global store;
- MM-05.3 mutations live in `data-access` and invalidate the owner's keys;
- MM-05.4 a journey with behaviour has a screen hook testable without rendering;
- MM-05.5 forms use react-hook-form + Zod and the payload comes from a tested pure function;
- MM-05.6 tokens are never in the query cache and refresh is single-flight.

## Cross-links

- Web counterpart: `../../frontend-modules/reference/data-and-state.md`.
- Offline package: [`offline-and-storage.md`](offline-and-storage.md).
- Secrets and sessions: [`security.md`](security.md).
- Functions and names: `../../clean-code/`.

## Sources

- [TanStack Query on React Native](https://tanstack.com/query/latest/docs/framework/react/react-native)
- [React Hook Form](https://react-hook-form.com/get-started#ReactNative)
- [Zod](https://zod.dev/)
