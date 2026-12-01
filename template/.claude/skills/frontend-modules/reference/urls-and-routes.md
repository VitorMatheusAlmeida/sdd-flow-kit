# URLs and routes — what goes in the address

## 1. Principle

The URL has two roles, and only two:
- the **path** says which resource (`/cursos/[courseId]`);
- the **searchParams** hold the state worth sharing and surviving a reload: filter, search, sort, page, tab.

Everything else stays out of the address. This holds for the URL the user sees **and** for the URL the frontend calls on the API: **a list of ids does not go in a query string** (`GET /companies?ids=1,2,3`).

## 2. Why

What is in the URL gets copied, pasted, kept in history, in server and proxy logs, and in analytics tools. So:
- sensitive data there leaks;
- transient state there (an open modal, a draft) makes the link open a screen in a state nobody asked for;
- a list of ids there clutters the address, grows with the page until it hits the length limit (414), exposes internal identifiers in logs and says nothing about what the screen is.

A filter in the URL, on the other hand, is what makes a screen shareable and reload-proof.

In an API call, a list of ids in a query string is usually a symptom of something else: the frontend is assembling data the route should deliver, or the backend lacks a purpose-built route for the label.

## 3. Example

Every snippet comes from the [worked example](./worked-example.md).

### searchParams read through a schema, with defaults

```ts
// courses/data-access/schema.ts
export const courseFiltersSchema = z.object({
  busca: z.string().trim().optional(),
  situacao: z.enum(['publicado', 'rascunho']).optional(),
  pagina: z.coerce.number().int().min(1).catch(1),
});
export type CourseFilters = z.infer<typeof courseFiltersSchema>;
```

The page reads `courseFiltersSchema.parse(searchParams)`. An invalid value falls back to the default instead of breaking the screen. The URL names are in the product language (pt-BR here), because the user sees them; the type is translated for the call in `api.ts`.

### Filter changed, page goes back to 1

```ts
function applyFilter(params: URLSearchParams, key: string, value: string | undefined) {
  value ? params.set(key, value) : params.delete(key);
  params.delete('pagina'); // new filter, first page
  return params;
}
```

Text search updates the URL with a debounce and with `replace`, so history does not get one entry per keystroke.

### Stays out of the URL

| Does not go in the URL | Where it lives |
|---|---|
| sensitive data (tax id, token, someone else's e-mail) | request body, server session |
| open modal, hovered item, form draft | local state |
| derived data (total, count) | computed from the response |
| list of ids | see below |

### Labels of many records of another owner: no list of ids in the query

To show the course name on each enrollment, or the company name on each person, the order is:

1. **The screen's route already returns the label.** It is the right way when the owner can answer through the port: the backend of the worked example already returns `courseTitle` on each enrollment.
2. **Small, bounded catalogue** (dozens of items that do not grow with use): an options route (`GET /courses/options` → `[{ id, label }]`). It is cached with a long `staleTime` and reused by the filter select and the row labels. One call, no id in the URL.
3. **A set that grows with use**: a batch in the body, with a purpose name: `POST /enrollments/course-counts` with `{ courseIds }`. The list is bounded by the page size, and the response has the same shape as a read. It is a read, with no side effect, and it is not cached by URL.

```ts
// enrollments/data-access/api.ts
export function fetchCourseCounts(courseIds: number[]) {
  return api.post<CourseCount[]>('/enrollments/course-counts', { courseIds }); // ✅ ids in the body
}
// ❌ api.get(`/enrollments/counts?courseIds=${courseIds.join(',')}`)
```

```ts
// enrollments/data-access/queries.ts — the ids in the cache key, not in the URL
export function useEnrollmentCounts(courseIds: number[]) {
  return useQuery({
    queryKey: [...enrollmentKeys.all, 'course-counts', [...courseIds].sort()],
    queryFn: () => fetchCourseCounts(courseIds),
    enabled: courseIds.length > 0,
  });
}
```

### The record id in the path

`/cursos/42` is identity and may stay. What the skill avoids is a **list** of ids, and an id meaningless to the reader loose in a query string. If the project decides not to expose database ids in the path (slug, public code), that decision belongs to its constitution.

## 4. Checklist

- [ ] The path says which resource, and searchParams hold only filter, search, sort, page and tab?
- [ ] searchParams are read through a zod schema, with defaults when missing or invalid?
- [ ] Changing a filter goes back to page 1, and text search uses a debounce with `replace`?
- [ ] No sensitive data, transient state, derived data or list of ids in the screen URL?
- [ ] No list of ids in a query string in API calls?
- [ ] The label of another owner comes from the route itself; if not, from an options route (bounded catalogue) or a batch in the body (growing set)?
- [ ] The batch in the body has a purpose name, is bounded by the page and enters the cache key with sorted ids?

## 5. Cross-links

- Composing two owners in a hook: `boundaries.md`.
- The backend side (when the owner can or cannot answer): `../../modulos-backend/reference/escrita-entre-modulos.md`, rule 7.
- What never goes to the browser: `security.md`.
