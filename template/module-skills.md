# Architecture module skills

The installer reads this file to explain each optional architecture skill. `clean-code` is always installed and is not part of this selection.

## backend

### Purpose

Adds scalable NestJS and Prisma backend guidance for module ownership, authorization, persistence, transactions, migrations, queues, caching, observability, privacy, testing, and releases.

### Best for

Repositories that contain a NestJS and Prisma API, worker, or server application.

### Includes

- `backend-modules`
- Its local architecture, security, privacy, versioning, and worked-example references.

### Requirements

- Intended for NestJS and Prisma. Other backend stacks should not select it unless the guidance will be adapted.
- `clean-code` is installed automatically as the technology-neutral baseline.

## frontend

### Purpose

Adds scalable React and Next.js App Router guidance for scope-by-type boundaries, generated API contracts, server/client composition, URL state, browser security, privacy, accessibility, cognitive walkthroughs, realistic task evidence, testing, and releases.

### Best for

Repositories that contain a React and Next.js web application using the App Router.

### Includes

- `frontend-modules`
- `visual-design` — visual direction, the design contract (`DESIGN.md`), an offline reference library and design review; also installed with `mobile`.
- Its local boundary, data, route, security, privacy, accessibility, journey-review, testing, and example references.

### Requirements

- Intended for React and Next.js App Router. Other frontend stacks should not select it unless the guidance will be adapted.
- `clean-code` is installed automatically as the technology-neutral baseline.

## mobile

### Purpose

Adds scalable React Native and Expo guidance for scope-by-type boundaries, device capability drivers, navigation, deep links, offline data, protected storage, privacy, accessibility, cognitive walkthroughs, realistic task evidence, testing, OTA updates, and store releases.

### Best for

Repositories that contain a React Native and Expo mobile application.

### Includes

- `mobile-modules`
- `visual-design` — visual direction, the design contract (`DESIGN.md`), an offline reference library and design review; also installed with `frontend`.
- Its local device, storage, navigation, security, privacy, accessibility, journey-review, testing, and release references.

### Requirements

- Intended for React Native and Expo. Other mobile stacks should not select it unless the guidance will be adapted.
- `clean-code` is installed automatically as the technology-neutral baseline.
