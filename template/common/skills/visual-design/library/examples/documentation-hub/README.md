# documentation-hub

**Boldness 2 · read, operate · regular · software, service**

A reference site people search and jump through: sidebar navigation with the current page, code blocks with language tabs and copy, an on-page index.

## When to use

- API docs, help centers, handbooks, internal knowledge bases.
- Visitors arrive with one question and leave when it is answered.

## When not to use

- One long text read start to end → `reading-column`.
- A page whose job is to convince → `product-editorial`.

## Composition

- Header with product name and version; sidebar with groups and the current page marked.
- Breadcrumb, h1, one-line summary of what the page returns.
- Parameter table, then a `tablist` of languages over a code block with a copy button.
- On-page index on wide screens; sidebar becomes a disclosure on narrow screens.

## Motion

Color transitions on tabs and links (120 ms). Copy confirmation is text, announced politely.

## Accessibility

- Text 15.62:1; muted 5.6:1 on the sidebar surface; primary 6.04:1.
- Tabs follow the ARIA tabs pattern: arrow keys move, Home/End jump, only the selected tab is in the tab order.
- Focus ring 2 px with offset on links, tabs and the copy button.

Preview: `preview.html` (offline; fonts in `fonts/`).
