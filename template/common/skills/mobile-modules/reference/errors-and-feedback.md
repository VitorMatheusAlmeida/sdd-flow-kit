# Errors and feedback

## Principle

The refusal message is the **API's**, filtered **once** in the HTTP client, with a fallback in the product language. Every read draws **loading, empty, error with retry, and offline**. Every mutation **blocks double submission**. The app has explicit screens for **expired session** and **update required**.

## Why

A mobile user is often on a bad network, with one thumb. A blank screen, a raw stack message or a button that can be tapped twice turns a slow moment into a duplicated action or an abandoned journey.

## Rules

- **One filter for API messages** in `shared/data-access/api/errors.ts`: take the message the API sent for the known error shape; otherwise a product-language fallback. Screens never build error text from a status code (MM-06.3).
- **Every read has four states:** loading, empty (with the next action), error (with retry), offline (with what still works). A failed load never becomes an empty list (MM-06.1).
- **Every mutation disables its trigger while pending** and sends an idempotency key when the API supports one (MM-06.2).
- **Expired session:** a 401 after a failed single-flight refresh sends the user to sign-in and then back to the original target.
- **Update required:** when the API rejects the app version, a blocking screen with a clear message and a store link (see [`contract.md`](contract.md)).
- **Permission denied** is a journey state, not an error (see [`device-capabilities.md`](device-capabilities.md)).
- **No details leak:** no token, scanned payload, personal data, request or response body in a message, log or crash report.
- **Announce changes:** a new error or a finished async action is announced to screen readers.

## Example

```ts
// shared/data-access/api/errors.ts: the single filter
const FALLBACK = 'Could not complete the operation agora. Tente novamente.';

export function toUserMessage(error: unknown): string {
  if (isApiError(error) && typeof error.body?.message === 'string') return error.body.message;
  return FALLBACK;
}
```

## Checklist

- MM-06.1 every read draws loading, empty, error with retry and offline;
- MM-06.2 every mutation blocks double submission;
- MM-06.3 API messages are filtered once, with a product-language fallback;
- expired-session and update-required screens exist;
- no sensitive content in messages, logs or crash reports.

## Sources

- [React Native accessibility](https://reactnative.dev/docs/accessibility)
