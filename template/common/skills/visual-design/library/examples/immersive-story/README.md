# immersive-story

**Boldness 5 · experience · airy · publication, place**

A scroll-told narrative: a sticky figure changes as the reader moves through steps, while DOM, focus and reading order stay intact (rule 8) and every moving medium has a pause.

## When to use

- A story with a quantity that changes over time or space (a flood, a migration, a construction).
- Readers arrive on purpose and give it minutes, not seconds.

## When not to use

- A message to grasp in one glance → `brand-campaign`.
- Text without a changing quantity → `reading-column`.

## Composition

- Title screen with date range and one line of context.
- Steps in DOM order, each with date, text and source; the sticky figure on the right (top third on phones).
- The figure: water level against a fixed landmark, a large readout, a polite live description.
- Sources and method below the story.

## Motion

- Level changes (900 ms) when a step becomes current; reduced motion jumps without interpolation.
- Water ripple loops every 6 s with a visible pause; starts paused with reduced motion; stops off-screen.
- No scroll hijacking, no snapping.

## Accessibility

- Text 15.24:1, primary 10.44:1, muted 8.97:1 on the background.
- The figure is `role="img"` with a name; its readout updates a `aria-live="polite"` description once per step.
- Story is complete without the figure, without script and with reduced motion.

Preview: `preview.html` (offline; fonts in `fonts/`).
