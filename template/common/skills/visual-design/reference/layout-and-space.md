# Layout and space

This file is the single home of responsiveness.

## Space

- Write the spatial thesis before editing: what is grouped, what leads, what waits.
- Group by proximity before adding a container. More space above a heading than below it.
- A 4 px (or 8 px) base with a documented scale; symmetric padding. **Density is a decision in pixels, repeated everywhere** ([boldness-scale.md](boldness-scale.md#density)).
- Uneven rhythm on purpose; repetition sustains recognition, variation is not a goal in itself.
- Empty space without structure is a defect: on institutional pages, a section more than 35 % empty warns and more than 50 % fails review.

## Grid (default for levels 1–3)

- One wrap for everything; 12 columns; blocks start on a column line; at most two text start lines per section; equal outer margins.
- Proportions declare relations: a 280 px sidebar serves the content; a 360 px sidebar is its peer.
- One focal point per view. When two things want to lead, the problem is hierarchy, not layout.
- At levels 1–3 elements stay inside their section; at 4–5 they may cross section edges when `DESIGN.md` records it.
- Bento only when the content truly has items of different sizes.
- One object never carries the page: the whole object in the hero plus at most two sections.

## First fold

Never ends on a cropped visual (show it whole, or bleed it on purpose). The primary action is above the fold.

## Responsiveness

- Breakpoints come from the content, not from device lists. Restructure, never stretch: a table becomes cards; a sidebar becomes a sheet.
- Detect input (`pointer`, `hover`), not screen size: hover effects only with a fine pointer.
- Check widths: 320, 375/390, 768, 820, 1024, 1440 and ultra-wide (50 % zoom).
- Text expands 30–40 % in translation; set `min-width: 0` on flex and grid children; survive 200 % zoom; use logical properties.
- Safe areas on notched screens; `100dvh` for app shells, `100svh` for heroes.
- Horizontal scroll on mobile only for a set of items of the same kind, with a visible affordance, keyboard access and no essential action hidden; never for primary content.
- Titles drop to 40–50 % of their desktop size at 390 px; the level shows through color, media and form ([boldness-scale.md](boldness-scale.md#on-mobile-390-px)).

## Surfaces and depth

- **One depth strategy**: borders only, subtle shadows, layered shadows, or surface shifts. Never mix them.
- Numbered elevation with small steps; a popover sits one level above its parent; inputs slightly darker than their surroundings; the sidebar shares the canvas background.
- Low-opacity borders; layered shadows (ambient + direct); no blurred resting shadow on institutional archetypes.
- **Two levels, never three** (card > panel > fragment). Never a card inside a card; a card is not needed for basic layout.
- Radius on a scale (sharp 4/6/8, soft 8/12/20, round 10/16/24) and concentric: outer radius = inner radius + padding, never below 6 on nested shapes.
- Translucent materials only when `DESIGN.md` chooses them; then never translucent on translucent, and honor `prefers-reduced-transparency` and `prefers-contrast`.
- Imitated material (bevels, embossing, stamped metal in CSS) is a strong sign of machine-made design.

## Components and states

- One system per page: one button shape, one link style, one card recipe; every instance looks **and behaves** the same.
- Exactly one filled button for the primary action per view; at most two buttons per row.
- Every interactive component shows default, hover, active, focus, disabled and selected; every view shows loading, empty, error, success and no-permission.
- Focus ring is immediate (never animated), 3:1 against adjacent colors and never covered by a fixed element.
- Targets at least 24 × 24 px (WCAG 2.5.8) — pagination dots and card icons included, even when the drawn shape is smaller; 44 px on touch widths; 8 px between targets; never overlapping.
- Pressing never changes layout; hover never moves a neighbor.
- No structural hacks: negative margins undoing padding, escape `calc()`, absolute positioning to leave the flow.

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
