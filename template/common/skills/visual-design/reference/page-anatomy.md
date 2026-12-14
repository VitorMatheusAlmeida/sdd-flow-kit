# Page anatomy

Everything that composes the design of a page, in the order a page is decided. Use it three ways: as the checklist of a direction (nothing left to the model's default), as the vocabulary of a review ("the rhythm of section 3 breaks", not "it looks off"), and as the shape of a composition recipe in `library/patterns/`.

A page is decided from the outside in: **purpose → skeleton → navigation → first screen → sections → components → surface → motion → states → responsive**. Deciding a later layer first (a card style before the section order) is how pages end up as stacked defaults.

```text
purpose ─► skeleton ─► navigation ─► first screen ─► sections ─► components
                                                                   │
responsive ◄─ states ◄─ motion ◄─ surface (type, color, shape, depth, imagery)
```

## 1. Purpose and register

| Element | Decide | Observable as |
|---|---|---|
| Page type | landing, listing, detail, dashboard, workspace (board, table, editor), form flow, article, docs | the dominant section kinds |
| Mode | persuade, operate, read, experience | [boldness-scale.md](boldness-scale.md) |
| Primary task | the one verb the page exists for | the first primary action and where it sits |
| Boldness and density | level 1–5, compact / regular / airy | four signals + rows per screen |
| Voice | how labels, headings and empty states speak | [ux-writing-and-states.md](ux-writing-and-states.md) |

## 2. Skeleton (macro layout)

| Element | Options | Notes |
|---|---|---|
| Frame | single column · centered container · sidebar + content · three panes (nav, list, detail) · full-bleed canvas | workspaces use panes; landings use full-bleed bands inside a container |
| Container width | e.g. 1120–1280 px for landings, fluid for workspaces | text never takes the full container: measure 45–75 characters |
| Grid | columns (12 is the common base), gutter, margins | record the splits used: 12, 8/4, 7/5, 6/6, 4/4/4, 3/3/3/3 |
| Section order | the sequence of section kinds (§4) | the story of the page; recorded as a recipe |
| Rhythm | vertical spacing between sections, alternation of backgrounds, height of each section in screens | monotony (all sections equal) and noise (every section different) are both defects |
| Alignment | left-aligned axis, centered, asymmetric | one dominant axis per page; centered text only for short blocks |
| Layering | overlaps, elements crossing section edges, sticky layers | a level 4–5 device; record it |

## 3. Navigation

| Element | Options |
|---|---|
| Header | height; static, sticky, fixed, hide-on-scroll; solid, transparent over the hero, blurred; one or two rows |
| Header content | logo position (left / center), menu items, search, account, primary action, language |
| Menu pattern | inline links, mega menu, drawer (mobile), command palette |
| Sidebar (systems) | width, collapsible, grouped sections, icons + labels, active state, nesting depth |
| Secondary navigation | tabs, segmented control, breadcrumbs, in-page index, back link |
| Mobile | hamburger + drawer, bottom bar (3–5 items), sticky action bar |
| Footer | columns of links, newsletter, legal, social; height relative to the page |
| Utilities | skip link, back-to-top, sticky primary action |

## 4. Sections (the vocabulary of page blocks)

| Kind | What it is | Decide |
|---|---|---|
| Hero | the first screen | composition (text left + media right, centered, full-bleed media with text over it, split screen, search-first), height (in screens), what is above the fold |
| Search / filter bar | the entry of listing pages | position (inside the hero or below), fields, chips |
| Collection | repeated items: cards, tiles, rows | items per row, card anatomy (§5), gap, how many before "more" |
| Carousel / rail | horizontal set | items visible, peek of the next, controls (arrows, dots, progress), autoplay and pause |
| Feature band | alternating text + media rows | which side the media starts on, alternation |
| Statistics | large numbers with labels | only real figures ([PRODUCT.md](../templates/PRODUCT.md)) |
| Logo strip / proof | partners, press | only real ones |
| Promotion / offer | price, coupon, deadline | a real deadline only; offer separated from content |
| Map / locations | cities, venues | map or list, filter by place |
| Timeline / schedule | days, hours, steps | horizontal or vertical, current item marked |
| Table | rows and columns of records | §5 table anatomy |
| Board | columns of cards (kanban) | §5 board anatomy |
| Dashboard | KPI tiles + charts + recent items | number of KPIs, chart types, period selector |
| Form | fields and an action | single column, steps, inline validation |
| FAQ / accordion | questions | open one at a time or many |
| Call-to-action band | one action before the footer | background, size |
| Media / story | full-width image, video, scrollytelling | caption, pause, scroll-driven or not |
| Footer | see §3 | |

Each section has: **kind, height (screens), background (color / image / gradient / none), columns and split, content width, heading size and alignment, edge to the next section** (straight, rule, overlap, angled or wavy cut).

## 5. Components (anatomy)

| Component | Anatomy to decide |
|---|---|
| Button | hierarchy (primary, secondary, tertiary, destructive), fill / outline / text, shape (square, rounded, pill), height, icon position, states |
| Link | underline or not, color, visited |
| Card | media position (top, left, background), media share, title, metadata, badges, actions, whole-card link or not, border vs shadow vs fill, radius, hover |
| Badge / chip / tag | fill, outline, shape, size, status colors |
| Input | label position (above, floating, inline), height, border vs fill, helper and error text placement |
| Select, date picker, combobox | native or custom, search inside |
| Table | density (row height), header style, sticky header and first column, zebra or rules, row actions, selection checkboxes, sorting, pagination vs infinite, empty and loading rows, numeric alignment (right, tabular figures) |
| Board (kanban) | column width, column header (name, count, WIP limit, add), card anatomy (title, labels, assignee avatars, due date, priority), drag handle and drop indicator, swimlanes, horizontal scroll |
| Chart | type per question (trend: line; parts: bar, not pie beyond 3; distribution: histogram), axis and grid weight, legend position, colors by series, tooltip |
| KPI tile | value, label, change vs period, sparkline |
| Avatar | size, shape, initials fallback, stack |
| Icon | one family, stroke or fill, sizes per level (16 / 20 / 24), always with a name when alone |
| Dialog, drawer, popover, tooltip | width, entry, dismissal |
| Toast / banner / inline alert | position, duration, severity colors |
| Tabs, segmented control, accordion | indicator style, motion |
| Pagination, dots, progress | size (≥ 24 px target), current-item marking |
| Empty, loading, error states | illustration or not, skeleton vs spinner, next action |

## 6. Surface

| Layer | Elements | Reference |
|---|---|---|
| Typography | families (display, text, mono), scale and ratio, weights, line height, letter spacing, case of labels, numerals (tabular for data), measure | [typography.md](typography.md) |
| Color | palette strategy (restrained → drenched), roles (background, surface, text, primary, accent, status), area of brand color, dark or light, contrast | [color.md](color.md) |
| Shape | radius scale and where each applies, borders, dividers | [layout-and-space.md](layout-and-space.md) |
| Depth | flat, borders, shadows (levels), blur, layering | |
| Space | spacing scale, section padding, gaps, density | [layout-and-space.md](layout-and-space.md) |
| Imagery | photo vs illustration vs 3D vs abstract, aspect ratios, crop, full-bleed vs contained, rounded or not, text over image (with scrim), treatment (duotone, grain, cut-out) | [imagery.md](imagery.md) |
| Iconography | family, weight, size | |
| Texture and background | solid, gradient, pattern, noise, shapes; the signature element | |

## 7. Motion

| Element | Options | Decide |
|---|---|---|
| Load choreography | the first screen enters: headline by line or word, media scale or clip, staggered items | duration, delay, stagger, easing |
| Scroll reveal | fade, slide up 16–40 px, clip, scale, blur | which roles reveal (headings, items, media); once or every time |
| Scroll-linked | parallax, sticky scenes, progress, horizontal scroll inside vertical, pinned section | the page's "moment" (levels 4–5) |
| Continuous | marquee, rotating badge, ambient loop, video | always with pause; speed |
| Hover and press | lift, color, underline, image zoom, cursor follower | per element role; duration 120–250 ms |
| Transitions | page, tab, dialog, drawer, list reorder, drag | |
| Feedback | toast, progress, success | |
| Tokens | durations (fast / base / slow), easing per role (enter, exit, move), distance | [motion.md](motion.md) |
| Accessibility | reduced-motion alternative for every animation; pause for anything over 5 s; content never hidden behind an animation | hard gate |

## 8. Interaction and states

Hover, focus (visible ring), active, selected, disabled, loading, empty, error, success; drag and drop; keyboard shortcuts; selection (single, multiple, range); inline editing; undo; optimistic updates; filters and sorting persisted in the URL.

## 9. Responsive

Per breakpoint (1440 · 1024 · 768 · 390): what reflows (columns → stack), what hides or collapses (sidebar → drawer, table → cards or horizontal scroll), what changes size (display type falls to about 40–50 % of desktop), what becomes sticky (action bar), touch targets (44 px), inputs ≥ 16 px.

## 10. Recording a page decision

A direction is complete when `DESIGN.md` records, besides tokens: the **frame**, the **section recipe of the main pages** (kind, height, background, columns, edge), the **card / table / board anatomy** the product uses, and the **motion map** (which roles move, how, when). Write the recipe in Surface Variants or as prose under Layout and Motion; the library's [patterns](../library/patterns/README.md) show the format.
