# Frontend security — the browser is not a place of trust

## 1. Principle

Everything that reaches the browser can be read and changed by whoever uses it. So:
- the frontend **keeps no secret** and no token readable by JavaScript;
- the frontend **does not decide permission**: hiding a button is experience, not protection. The API is what refuses;
- all text that comes from outside is **escaped**;
- every redirect that comes from a parameter is **validated**.

## 2. Why

Broken access control is the first risk of the OWASP Top 10 (2025), and the frontend is where it looks solved without being so: the button disappears, but the route stays open. XSS steals whatever JavaScript can reach, so the token has to be out of reach. A `NEXT_PUBLIC_*` variable is embedded in the bundle, which anyone can download. An unvalidated `?next=` turns the system's login into a page that leads to a fake site.

## 3. Example

Every snippet comes from the [worked example](./worked-example.md).

### Session

- Token in an `httpOnly`, `Secure` and `SameSite=Lax` (or `Strict`) cookie, set by the backend. JavaScript never reads it, and the transport sends credentials (`withCredentials` / `credentials: 'include'`).
- No token, tax id or personal data in `localStorage`, `sessionStorage` or the URL.
- With a cookie session, mutations need CSRF protection: `SameSite` on the cookie and, if the API accepts another origin, an anti-CSRF token or an `Origin` check in the backend.

### Environment

- `NEXT_PUBLIC_*` only for what may be public: the API URL, a public map key. A secret has no prefix and is read only on the server.
- A module that may only run on the server imports `server-only`, so the build fails if it leaks to the client.

### Outside text

- React escapes text by itself. `dangerouslySetInnerHTML` only with sanitized HTML (DOMPurify) and in one `shared/ui/` component that is the only one doing it.
- An `href` built from outside data accepts only `http:`/`https:` (never `javascript:`). An external link opens with `rel="noopener noreferrer"`.

### Redirects

```ts
// shared/util/safe-redirect.ts
export function safeRedirect(target: string | null): string {
  return target && target.startsWith('/') && !target.startsWith('//') ? target : '/';
}
```

Internal paths only. An absolute address coming from a parameter never becomes a destination.

### Permission belongs to the API

The frontend hides the action a person cannot take, so as not to offer what will be refused, but it reads that **from the session the API delivered**, never from a rule of its own. The backend route refuses anyway. A screen protected on the server checks the session before rendering (middleware or layout), without depending on client JavaScript.

### Headers

A content security policy (CSP) with `default-src 'self'` as a starting point and nonces on scripts, `frame-ancestors 'none'` against clickjacking, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`. They live in `next.config` or the middleware, in one place.

### Files

Upload: the frontend checks type and size for quick feedback, and the backend checks again. A sensitive document is downloaded through an authenticated route, never through a permanent public link.

### Dependencies

`npm audit` in CI, with no open high vulnerability. A new package only when needed (skill `clean-code`, complexity and dependencies).

## 4. Checklist

- [ ] Token only in an `httpOnly`/`Secure`/`SameSite` cookie, never in storage or the URL?
- [ ] Mutations protected against CSRF (`SameSite` cookie and, with another origin, a token or an `Origin` check)?
- [ ] No secret in `NEXT_PUBLIC_*`, and server files marked with `server-only`?
- [ ] `dangerouslySetInnerHTML` only with sanitization, in a single component?
- [ ] An `href` from outside data only with `http(s):`, and external links with `rel="noopener noreferrer"`?
- [ ] A redirect from a parameter accepts only an internal path?
- [ ] No permission decided in the frontend: it comes from the session, and a protected screen checks the session on the server?
- [ ] CSP and security headers defined in one place?
- [ ] No sensitive data in the URL, in browser logs or in analytics tools?
- [ ] `npm audit` with no open high vulnerability?

## 5. Cross-links

- The backend side (authorization by resource, validation, rate limiting): `../../modulos-backend/reference/seguranca.md`.
- What does not go in the URL: `urls-and-routes.md`.
- Error messages without technical detail: `errors-and-feedback.md`.
