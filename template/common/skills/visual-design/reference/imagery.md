# Imagery and icons

## Where images come from

In this order: the client's own material → a listed substitute → nothing (a real interface or type carries the space). Never an image that is almost right, and never mood instead of the subject. The kit never searches or downloads images.

- Record the provenance of every image: `client`, `commissioned` or `substitute`, and report what the client still needs to provide.
- Images follow `PRODUCT.md` → available evidence. No generated people, logos or charts; no stock metaphors (rockets, light bulbs, gears).
- Images that are too clean or uniform read as generated; prefer real material with its texture.

## Showing the product

- A UI fragment shows the **subject of the product**, never a generic dashboard.
- An interface illustration built with DOM (a fake window, a mock table) is decoration: mark it `inert` and `aria-hidden="true"` so keyboard and screen readers skip it.

## Media in the page

- The hero image uses `<img fetchpriority="high">`, never lazy and never a CSS background; every media element has dimensions or `aspect-ratio`.
- Third-party media whose aspect ratio does not fit the slot (a portrait poster in a landscape banner) is centered over a blurred, scaled extension of itself instead of being cropped or stretched.
- Moving media follows [motion.md](motion.md#moving-media): its own pause control and muted autoplay only.

## Icons

- One icon set, one style per level (filled or outline), constant stroke, size as a token; the set is chosen in `DESIGN.md`, not imported by reflex.
- Icons that carry meaning reach 3:1 against their background.
- No emoji as structure; no icon imitating a brand logo.
- An icon-only control always has an accessible name (`aria-label` or visually hidden text).
- One arrow, one style, only on actions that lead somewhere else; arrows on every link and button are part of a catalogued cluster.

## Charts

A chart has a question as its title and a table alternative; it never relies on color alone.
