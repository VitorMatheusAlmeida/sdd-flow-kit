# brand-campaign

**Boldness 4 · persuade, experience · airy · service, physical-product, place**

A campaign page with one message: a drenched color field, oversized display type and a scroll-linked reveal declared in `DESIGN.md`, all of it readable at a glance on a phone.

## When to use

- Time-boxed campaigns, launches, festivals, awareness months.
- The brand has a strong two-color identity that can cover every surface.

## When not to use

- Many offers to browse → `marketplace-showcase`.
- A story that must be told in sequence → `immersive-story`.

## Composition

- Oversized headline (dates included) filling the first screen; one sentence and one button.
- Lane-stripe dividers between full-bleed sections.
- Three ride sections: route name as display headline, date, distance, meeting point.
- Closing section with the same button.

## Motion

- Section headlines reveal with the scroll (`animation-timeline: view()`, range `entry 0% cover 35%`) inside `@supports` and `prefers-reduced-motion: no-preference`.
- Without support or with reduced motion the headlines are in place from the start; nothing depends on the motion.

## Accessibility

- Yellow on blue 7.42:1, text on blue 11.55:1, muted 8.31:1.
- Display headlines are real `h1`/`h2` text, never images; line length of body ≤ 60ch.
- Display at 120 px (6× body, the top of level 4), fluid size keeps 200% zoom without horizontal scroll.

Preview: `preview.html` (offline; fonts in `fonts/`).
