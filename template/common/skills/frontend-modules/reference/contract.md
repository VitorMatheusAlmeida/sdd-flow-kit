# Contract — types generated from OpenAPI, breaks blocked in CI

## 1. Principle

With frontend and backend in separate repositories, the contract is the only link between them. So:
- **it is generated, not hand-written:** the frontend's types and HTTP client come from the OpenAPI the backend publishes;
- **a break is blocked before merge:** the backend CI compares the PR's OpenAPI with the base's and refuses an incompatible change; the frontend CI regenerates the client and fails if the result changed without a commit.

## 2. Why

A hand-written type in the frontend lies silently:
1. the backend renames `isPublished` to `published`;
2. the frontend compiles, because its type still says `isPublished`;
3. the screen shows "Rascunho" for every published course.

No test in either repository catches it, because each one is right against itself. With the generated client, the rename becomes a compile error in the frontend; with `oasdiff`, it becomes a blocked PR in the backend until someone decides (expand → migrate → contract).

## 3. Example

Every snippet comes from the [worked example](./worked-example.md).

### The flow between repositories

```text
API (Nest + Swagger)                        Frontend
  build generates openapi.json ──publishes──►  shared/data-access/api/generated/   (generated, never edited)
  CI: oasdiff breaking                          CI: regenerates; git diff --exit-code
      --fail-on ERR against main                    fails if it changed without a commit
```

The OpenAPI is published as a versioned artifact (package, release or file in the backend repository). The generator (orval, hey-api or openapi-typescript) is a project decision, recorded in the frontend spec.

### `data-access` wraps the generated client

```ts
// courses/data-access/api.ts
import { coursesControllerFindAll, coursesControllerPublish } from '@/shared/data-access/api/generated';

export async function fetchCourses(filters: CourseFilters) {
  return coursesControllerFindAll(toCourseQuery(filters)); // the URL speaks the product language; the contract, its own
}

export const publishCourse = (id: number) => coursesControllerPublish(id);
```

The rest of the frontend imports from the scope's `data-access`, never from `generated/` directly. So when the generator changes, only `data-access` changes.

### A breaking change

A field removed, renamed or made required on input is a break. The backend follows expand → migrate → contract: it adds the new one, the frontend migrates, the old one goes later. `oasdiff` accepts a declared deprecation without blocking.

## 4. Checklist

- [ ] API types and client are generated from OpenAPI, in a folder nobody edits?
- [ ] Only `data-access` imports from `generated/`?
- [ ] The backend CI blocks contract breaks against the base?
- [ ] The frontend CI regenerates the client and fails if it changed without a commit?
- [ ] An unavoidable break follows expand → migrate → contract?

## 5. Cross-links

- Where `data-access` lives: `module-anatomy.md`.
- API errors in a single helper, on top of the transport: `errors-and-feedback.md`.
