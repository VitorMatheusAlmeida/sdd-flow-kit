# Errors and feedback — the API's message, three states per read

## 1. Principle

The refusal message belongs to the **backend**. The frontend shows the `message` the API sent, filtered **once** in the transport (`shared/data-access/api/errors.ts`), with a generic fallback in the product language. It never maps status codes to its own text. It never shows a raw body, a stack or an internal identifier. Every read has three drawn states (loading, empty, error), and every mutation has waiting, success and refusal.

## 2. Why

Error text invented in the frontend duplicates a decision that belongs to the API, and the two diverge at the first change. A `catch` scattered in each component, each with its own fallback, is how a leaked technical error reaches the screen. A screen that only draws the happy path flashes empty while loading, shows "no results" when it actually failed, and lets the user click "save" twice.

## 3. Example

Every snippet comes from the [worked example](./worked-example.md).

### One place decides what is presentable

```ts
// shared/data-access/api/errors.ts
const FALLBACK = 'Não foi possível concluir. Tente de novo.';

export function presentableMessage(error: unknown): string {
  const message = isApiError(error) ? error.body?.message : undefined;
  return typeof message === 'string' && message.length <= 300 ? message : FALLBACK;
}
```

The transport applies this to every error response. The component only shows `presentableMessage(error)`.

### The three states of a read

```tsx
// courses/feature-catalog/components/courses-section.tsx — the feature decides the state; ui only draws
if (query.isPending) return <TableSkeleton rows={10} />;                  // final shape, no jump
if (query.isError) return <ErrorAlert message={presentableMessage(query.error)} onRetry={query.refetch} />;
if (query.data.items.length === 0) return <EmptyState title="Nenhum curso" action={<NewCourseButton />} />;
```

Empty with an active filter says it is the filter and offers to clear it. `error.tsx` and `not-found.tsx` per segment cover a failed read on the server.

### Mutations

- the button waits and is disabled while sending: no double submission;
- success through a short toast, or through the screen itself updating;
- refusal: the API's `message`. If the API pointed to a field, it goes on the field (`setError`).

## 4. Checklist

- [ ] The screen shows the API's `message`, filtered in a single helper, with a fallback in the product language?
- [ ] No `switch` on status turned into text, no raw body on screen?
- [ ] Every read draws loading (in its final shape), empty (with an action) and error (with retry)?
- [ ] A segment that can fail on its own has `error.tsx` / `not-found.tsx`?
- [ ] Every mutation blocks double submission and shows success and refusal?

## 5. Cross-links

- The backend answers with a message of the concept, with no technical detail: `../../modulos-backend/reference/operation-vocabulary-and-order.md`.
- Where reads and mutations live: `data-and-state.md`.
