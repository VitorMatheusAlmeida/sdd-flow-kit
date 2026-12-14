# Archetype catalog

Kit-authored starting points. Each folder in `examples/` has `DESIGN.md` (normative, validated), `preview.html` (offline), `fonts/` (OFL, local) and `README.md` (when to use, when not, composition, motion, accessibility). `catalog.json` is what `roll-direction.mjs` samples from.

## By boldness × mode

```
            read                 operate             persuade               experience
  1   ledger-institutional                         ledger-institutional
      reading-column
  2   precise-console        precise-console
      documentation-hub      documentation-hub
  3                                                 product-editorial
  4                                                 marketplace-showcase   brand-campaign
                                                    brand-campaign
  5                                                                        immersive-story
```

## One line each

- `ledger-institutional` (1, airy) — hierarchy by type and space alone; ruled cards; no hero media.
- `reading-column` (1, regular) — one 66ch column, screen serif, two-way footnotes.
- `precise-console` (2, compact) — filter rail and one table; mono digits; status by icon + word + color.
- `documentation-hub` (2, regular) — sidebar with current page, language tabs over code, on-page index.
- `product-editorial` (3, regular) — committed color field, asymmetric claim, product drawn in the DOM with `inert`.
- `marketplace-showcase` (4, regular) — rotating color banner with pause, keyboard rails, staggered cards.
- `brand-campaign` (4, airy) — drenched two-color page, oversized wide display, scroll-linked reveal.
- `immersive-story` (5, airy) — sticky figure that changes per step; DOM order kept; every loop pausable.

## Using an archetype

Never ship one verbatim. Roll a direction (`scripts/roll-direction.mjs`), take the committed candidate, then replace name, palette primary, type pair and content with the project's own. The archetype contributes structure, motion budget and accessibility decisions; the brief contributes everything else.
