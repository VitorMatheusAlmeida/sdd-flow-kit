# Motion

## Should it animate?

| Frequency of the interaction | Rule |
|---|---|
| 100+ times a day | never animate |
| dozens of times a day | reduce to the minimum |
| occasional | standard motion |
| rare | may carry delight |

Never animate a keyboard action. Valid purposes: spatial consistency, state, explanation, feedback, avoiding an abrupt change. Write the purpose in one line; without one, remove the motion.

## Tokens

`DESIGN.md` → `motion` fixes **one duration and one curve per role**: `state-change`, `surface-enter`, `surface-exit` (add roles only with a reason). The scan reports durations and curves outside the contract.

- Curves: ease-out for enter and exit, ease-in-out for movement on screen, linear for continuous motion, **never ease-in**. No bounce or overshoot unless a gesture carries momentum.
- Durations: press 100–160 ms; tooltip 125–200; dropdown 150–250; modal or drawer 200–500; interface under 300; an authored focal entrance 500–800. Exit faster than enter.
- Physics: never `scale(0)`; origin at the trigger (centered modals excepted); press at `scale(0.97)`; transitions rather than keyframes for fast interface.
- Animate only `transform` and `opacity` (exceptions: `clip-path`, a measured height); never `transition: all`.

## Layers for levels 1–3

Three layers and nothing more: a hero entrance (about 1.1 s, once), **one** orchestrated moment, and hover/press feedback.

## Choreography

- One entrance per container. Stagger 30–80 ms, **not uniform**, on **mount** only and never in frequent interface.
- Reveal on scroll only at levels 4–5, or inside the page's one moment.
- Exits run together. Motion survives interruption: never lock an entrance; animate from the presented value.
- A spinner or skeleton for an operation under 300 ms is a defect.

## Reduced motion (kit rule, stronger than WCAG AA)

Every animation has a `prefers-reduced-motion` alternative: less and softer, not zero. Choreography collapses to a fade; loops show their final frame. A global `0.01ms` override is a finding, not a solution.

## Moving media

Anything that moves for more than 5 seconds next to other content has its own pause, stop or hide control — **one control per moving item** (WCAG 2.2.2). Autoplay only muted and only for non-essential media.

## Content never waits for motion

Text and controls exist and are visible with scripts disabled and after every animation ends. Content hidden at rest is a blocking finding.

## The static rule

Every level 4–5 expression has a static variant: small screens, reduced motion, no script, failed module.

## Level 5

- One effect per page; at most four WebGL contexts; a static fallback; pause when off screen; sound only on opt-in; progressive enhancement.
- DOM, focus order and reading order stay intact: the scene decorates the content, it never replaces it.
- Avoid full-screen moving backgrounds, slow oscillation around 0.2 Hz and sudden brightness jumps.

## Removing motion

Before removing an animation, check what depended on it: an initial state hidden until the animation ran, code waiting for the end event, focus moved at the end.

## Delight

A one-sentence thesis; proportional to the effort it rewards; never delays completion to perform; still good the hundredth time.

## Glossary

| Term | Meaning |
|---|---|
| Choreography | the order and offsets in which related elements move |
| Easing | the speed curve of a transition |
| Entrance / exit | an element arriving on or leaving the screen |
| Interruption | a new input arriving while an animation runs |
| Orchestrated moment | the single place where a page spends its motion budget |
| Scroll-linked | motion whose progress follows the scroll position |
| Stagger | a delay between the starts of sibling animations |
| State change | a visual response to a change of state (selected, open, done) |

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
