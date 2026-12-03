# Errors and feedback

## Principle

The refusal message is the **API's**, filtered **once** in the transport, with a fallback in the product language. Every read draws **loading, empty, error with retry, and offline**. Every mutation **blocks double submission**. The app has explicit screens for **expired session** and **mandatory update**.

## Why

A mobile user is often on a bad network, in a queue, with a thumb. A blank screen, a raw stack message or a button that can be tapped twice turns a slow moment into a duplicated purchase or an abandoned flow.

## Rules

- **One filter for API messages** in the shared transport: take the message the API sent for the known error shapes; otherwise show a product-language fallback. Screens never build error text from a status code (MM-06.3).
- **Every read has four states:** loading, empty (with the next action), error (with retry), offline (with what still works) (MM-06.1).
- **Every mutation disables its trigger while pending** and uses an idempotency key when the API supports one (MM-06.2).
- **Expired session:** a 401 after a failed single-flight refresh sends the user to sign-in and then back to the original target. No partial screen with empty data.
- **Mandatory update:** when the API rejects the client version, show a blocking screen with a clear message and a store link (see [`contract.md`](contract.md)).
- **Permission denied** is a journey state, not an error (see [`device-capabilities.md`](device-capabilities.md)).
- **Do not leak details:** no token, QR payload, personal data, request or response body in an error message, log or crash report (see [`security.md`](security.md)).
- **Announce changes:** a new error or a finished async action is announced to screen readers (see [`components-accessibility-and-performance.md`](components-accessibility-and-performance.md)).

## Example

```ts
// shared/data-access/api/errors.ts: the single filter
const FALLBACK = 'Não foi possível concluir agora. Tente novamente.';

export function toUserMessage(error: unknown): string {
  if (isApiError(error) && typeof error.body?.message === 'string') return error.body.message;
  return FALLBACK;
}
```

```tsx
// enrollments/feature-pass/enrollment-pass-screen.tsx
const { pass } = useEnrollmentPassScreen(id);
if (pass.isPending) return <Loading />;
if (pass.isError) return <ErrorState message={toUserMessage(pass.error)} onRetry={pass.refetch} />;
if (!pass.data) return <EmptyState action="Ver minhas matrículas" />;
```

## Checklist

- MM-06.1 every read draws loading, empty, error with retry and offline;
- MM-06.2 every mutation blocks double submission;
- MM-06.3 API messages are filtered once, with a product-language fallback;
- expired-session and mandatory-update screens exist;
- no sensitive content in messages, logs or crash reports.

## Cross-links

- Web counterpart: `../../frontend-modules/reference/errors-and-feedback.md`.
- Error handling inside functions: `../../clean-code/`.

## Sources

- [React Native accessibility](https://reactnative.dev/docs/accessibility)
- Decision: the API owns refusal messages; the transport filters them once.
