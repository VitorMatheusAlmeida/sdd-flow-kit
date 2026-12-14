# marketplace-showcase

**Boldness 4 · persuade · regular · service, place, physical-product**

A lively marketplace front: a rotating banner of full color fields with a real pause control, showcase rails whose scroll is visible and keyboard-operable, image cards that arrive in a short stagger.

## When to use

- Many offers that change often (events, weekly boxes, classes, listings) and returning visitors.
- The brand can carry a full palette and motion.

## When not to use

- One product and one action → `product-editorial`.
- People who must operate on records all day → `precise-console`.

## Composition

- Header with search entry point; rotating banner (3 slides, one color each) with pause/play, previous/next and slide picker inside the bottom edge.
- "Esta semana" band; rails of 280 px cards with the next card cut at the edge and prev/next buttons above.
- Cards: illustration, producer and place, title, price with unit, delivery day.

## Motion

- Banner: auto-advance every 6 s with a 480 ms slide; stops on hover, on focus inside and with the pause button.
- Cards: 360 ms rise with 60 ms stagger, once.
- Reduced motion: no auto-advance, no slide movement, no stagger.

## Accessibility

- White on beet 6.81:1, ink on squash 9.97:1, white on blue 10.04:1; card meta 8.19:1.
- Banner is a `region` with `aria-roledescription="carrossel"`, each slide labelled "n de 3"; controls are buttons with names; the live region is off while rotating and polite when paused.
- Rail buttons are disabled at the ends; the rail itself is a focusable list that scrolls with arrow keys.

Preview: `preview.html` (offline; fonts in `fonts/`).
