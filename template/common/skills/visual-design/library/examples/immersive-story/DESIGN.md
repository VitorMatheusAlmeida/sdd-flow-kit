---
version: alpha
name: O ano em que o rio subiu
description: Scroll-told story of a fictional river town through the flood season, month by month, with a water-level figure that follows the reader.
status: normative
colors:
  primary: "#8fd3cf" # oklch(0.82 0.069 191) — river-surface teal under street lights
  on-primary: "#0e1a1f"
  background: "#0e1a1f" # oklch(0.21 0.02 226) — the river at night
  text: "#e6f0ef"
  muted: "#a9bcc0"
  water: "#2f6f7a"
  rule: "#24363d"
typography:
  display-xl:
    fontFamily: Newsreader, Georgia, serif
    fontSize: 88px
    fontWeight: 500
    lineHeight: 0.95
    letterSpacing: -0.02em
  step-lg:
    fontFamily: Newsreader, Georgia, serif
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: Newsreader, Georgia, serif
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: Hanken Grotesk, system-ui, sans-serif
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
  data-xl:
    fontFamily: Hanken Grotesk, system-ui, sans-serif
    fontSize: 64px
    fontWeight: 600
    lineHeight: 1
rounded:
  md: 8px
  full: 999px
spacing:
  unit: 8px
  step: 640px # minimum step height; 80vh of the viewport on the web
  gutter: 48px
motion:
  level-change:
    duration: 900ms
    timingFunction: cubic-bezier(0.65, 0, 0.35, 1)
  ripple:
    duration: 6000ms
    timingFunction: linear
  state-change:
    duration: 150ms
    timingFunction: ease-out
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
  title:
    textColor: "{colors.text}"
    typography: "{typography.display-xl}"
  step:
    textColor: "{colors.text}"
    typography: "{typography.step-lg}"
  step-date:
    textColor: "{colors.primary}"
    typography: "{typography.label-sm}"
  level-figure:
    backgroundColor: "{colors.water}"
    motion: "{motion.level-change}"
  level-readout:
    textColor: "{colors.primary}"
    typography: "{typography.data-xl}"
  media-control:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    motion: "{motion.state-change}"
  divider:
    borderColor: "{colors.rule}"
---

## Overview

A story read once, slowly, by someone who chose it. The figure — the river level against the town's church steps — stays beside the text and rises as the months pass. Boldness 5: scroll is the narrative device. Rule 8 holds: every step is real text in DOM order, the figure has a text equivalent, focus never jumps, and every moving medium can be paused.

## Colors

Drenched night. `{colors.background}` everywhere; `{colors.text}` for steps; `{colors.primary}` for dates, the level readout and the one control; `{colors.water}` fills the river in the figure; `{colors.muted}` for sources; `{colors.rule}` for dividers.

## Typography

- Newsreader — license: OFL-1.1 — files: fonts/newsreader/ — weights: 400, 500
- Hanken Grotesk — license: OFL-1.1 — files: fonts/hanken-grotesk/ — weights: 600

Newsreader for title and steps (`{typography.display-xl}`, `{typography.step-lg}`); Hanken Grotesk for dates and the level readout (`{typography.label-sm}`, `{typography.data-xl}`).

## Layout

Two columns (3 : 2): steps of `{spacing.step}` on the left, the sticky figure on the right. Gutter `{spacing.gutter}`, `{spacing.unit}` grid. Below 900 px the figure sticks to the top third and steps scroll over a solid panel.

## Elevation & Depth

Flat; the figure's water is the only filled shape.

## Shapes

`{rounded.md}` on step panels (phones), `{rounded.full}` on the media control.

## Motion & Micro-interaction

- Level: `{motion.level-change}` when a step becomes current (observed in the viewport). Reduced motion: the level jumps without interpolation.
- Ripple on the water surface: `{motion.ripple}`, looping; it has a visible pause button, starts paused with reduced motion, and stops when the figure leaves the screen.
- `{motion.state-change}` on the control.

## Voice & Content Strategy

Past tense, specific people and dates; every number has its source in a note below the story.

## Components

Title screen, steps (date, text, source), sticky level figure with readout and an accessible description that updates politely, pause/play for the ripple.

## Do's and Don'ts

- Do keep each step as plain text in order, because the story must be complete for a screen reader without the figure.
- Do pause every looping medium on request, because a six-second loop distracts readers who need stillness.
- Don't hijack scroll speed or snap: the reader controls the pace.

## Direction

```yaml
mode: experience
boldness: 5
density: airy
businessType: publication
reference: the flood marks painted on the church steps of a river town
seed: 5617
divergenceAxis: motion
rejectedDefaults:
  - full-screen video loop with a centered title and a scroll cue
  - parallax photo layers with text over images
alternativesConsidered:
  - id: reading-column
    axis: motion
    reason: the rising level is the story; a static figure cannot show twelve months
```

## Known Gaps

- Archive photographs of the flood pending rights clearance.
- Audio narration not planned.
