# Complexity and dependencies — the platform before the package

> A piece of the `clean-code` skill. Structure: principle → why → rules with examples → checklist → cross-links.

## Principle

Before adding a dependency — or a layer, a configuration option, a wrapper — go down the ladder: do **the language and the platform** (Node, the browser) solve it? Does **the framework** already in the project (Nest, Next, Prisma) solve it? Does **a dependency already installed** solve it? Only then a **new package**, with the reason recorded in the plan or the PR.

## Why it matters

- Every dependency is code you did not write, did not review and will have to update: transitive dependencies, vulnerabilities, major-version breaks, abandoned packages.
- Each extra package is a second way of doing the same thing: half the project uses one, half the other, and the reader must know both.
- The platform moved on: much of what needed a library a few years ago (`fetch`, `AbortSignal.timeout`, `crypto.randomUUID`, `structuredClone`, `Intl`) is native in Node and the browser today, with nothing to install.
- Complexity that enters the plan unquestioned never leaves: once implemented, removing it becomes a refactoring.

## The rules (with examples in our stack)

### 1. The ladder, in this order
1. **Language and platform** — what Node and the browser already bring.
2. **The project's framework** — what Nest, Next and Prisma already do.
3. **A dependency already installed** — what the project already pays to maintain.
4. **A new package** — only with the criteria of rule 3, and with the reason written down.

```ts
// bad: axios installed for a GET with a timeout
import axios from 'axios';
const { data } = await axios.get(`${baseUrl}/certificates/${enrollmentId}`, { timeout: 5000 });

// good: the platform already does it — fetch and AbortSignal are native
const response = await fetch(`${baseUrl}/certificates/${enrollmentId}`, { signal: AbortSignal.timeout(5000) });
if (!response.ok) throw new BadGatewayException('The certificate service did not respond');
const certificate = (await response.json()) as CertificateResponse;
```
A care the package hid and native code requires: `fetch` does **not** throw on 4xx/5xx — check `response.ok`. The call lives in an adapter, behind an interface of ours (`boundaries.md`).

### 2. What is usually installed for nothing

| Need | Already exists | Package that usually comes in without need |
|---|---|---|
| HTTP call | `fetch` + `AbortSignal.timeout` (Node and browser) | `axios`, `node-fetch`, `request` |
| Random id | `crypto.randomUUID()` | `uuid` |
| Deep copy | `structuredClone` | `lodash.clonedeep` |
| Currency, number and date in the product's locale | `Intl.NumberFormat`, `Intl.DateTimeFormat` | `numeral`, `moment` |
| Query string | `URL`, `URLSearchParams` | `qs` |
| Lists: sort, filter, group | `toSorted`, `filter`, `map`, `reduce` | `lodash`, `underscore` |
| Input validation in Nest | `class-validator` with `ValidationPipe` (already in the project) | `joi`, `yup` in parallel |
| Configuration in Nest | `ConfigModule` | manual `.env` reads scattered around |
| Data caching and revalidation in Next | Next's `fetch` (cache, `revalidate`) and Server Components | a data library just to fetch and store |

The table does not forbid packages: it says where to start. If native code does not cover the real case (a distributed queue, a Redis client, a PDF generator), the package comes in through rule 3.

### 3. A new package: the criteria
- **The problem is present**, not "just in case".
- **The ladder was walked down**: platform, framework and what is installed were compared and do not solve it — and the reason is written.
- **The package does one thing** and is small; its transitive dependencies were looked at.
- **It is maintained**: a recent release, answered issues, TypeScript types, a compatible licence, no known vulnerability.
- **It comes in behind an interface of ours** when it is a boundary (Redis, queue, e-mail, gateway): swapping the package does not touch its users.
- **It replaces, it does not add**: if the new package does what an old one did, the old one leaves in the same piece of work.

### 4. The same question applies to complexity that is not a package
A layer, a wrapper, a configuration option, a generic abstraction: each needs a present problem it solves. A wrapper over a wrapper, a configuration nobody changes and "generic for any case" are the same debt as an unnecessary dependency, only written by us. The deliberate exception: the layers and boundaries the project's architecture defines are not part of this count — simplicity applies **inside** each layer.

### 5. At planning time, not afterwards
The question is asked when the plan lists the dependencies, before the first line of code: the plan declares each new package with the problem and the reason the ladder does not solve it, or writes "none". A package that shows up in the PR without going through the plan is a review finding.

## Checklist (quick review)

- [ ] Does the language, the platform, the framework or an installed dependency solve it? (tested, not assumed)
- [ ] Does the new package solve a present problem, with the reason in the plan or the PR?
- [ ] Is it small, maintained, typed, compatibly licensed and free of known vulnerabilities?
- [ ] When it is a boundary, does it come in behind an interface of ours?
- [ ] If it replaces an old one, did the old one leave?
- [ ] Does a new layer, wrapper or option solve a present problem — not counting the layers of the architecture?

## Cross-links

- `boundaries.md` — a third-party package comes in behind **your** interface.
- `design-patterns.md` — the same question for patterns: does the simple alternative solve it?
- `design-and-concurrency.md` — "minimal classes", the rule that holds back excess.
- `smells.md` — *Speculative Generality* and dead code.
