---
version: alpha
name: Harbor Ledger
description: Tide and berth schedule for a small fishing port.
status: normative
colors:
  primary: "#1f4d3a" # oklch(0.38 0.06 160)
  on-primary: "#ffffff"
  background: "#f7f8f6"
  text: "#1b1f1d"
typography:
  display-lg:
    fontFamily: Source Serif 4, Georgia, serif
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.1
  body-md:
    fontFamily: Source Sans 3, system-ui, sans-serif
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: 4px
spacing:
  md: 16px
motion:
  state-change:
    duration: 150ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: "{spacing.md}"
    typography: "{typography.body-md}"
    motion: "{motion.state-change}"
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.display-lg}"
---

## Overview

A harbor notice board: plain, legible at dawn, trusted by people in a hurry.

## Colors

Restrained. `{colors.primary}` marks the next tide only.

## Typography

- Source Serif 4 — license: OFL-1.1 — files: public/fonts/source-serif-4/ — weights: 600
- Source Sans 3 — license: OFL-1.1 — files: public/fonts/source-sans-3/ — weights: 400

## Layout

Single column, 64ch measure, 8 px rhythm.

## Elevation & Depth

Borders only.

## Shapes

Small radius on controls only.

## Motion & Micro-interaction

State changes only, 150 ms; reduced motion removes transitions.

## Voice & Content Strategy

Short, factual, times first.

## Components

Primary button for the one action per screen.

## Do's and Don'ts

- Do keep `cluster:newspaper-grid` because the berth list copies the printed tide notice: ruled, square, mono times under a serif title.

- Do use `{colors.primary}` only for the next tide, because it is the one thing people scan for.

## Direction

```yaml
mode: read
boldness: 1
density: regular
businessType: place
reference: the chalk tide board at the harbor master's office
seed: 418
divergenceAxis: density
rejectedDefaults:
  - centered hero with a stock photo of boats
alternativesConsidered:
  - id: product-editorial
    axis: layout
    reason: a persuasive hero delays the only thing people come for, the next tide
```

## Surface Variants

```yaml
variants:
  - surface: staff console
    routes:
      - /staff/**
    overrides:
      - rounded.sm
    reason: harbor staff scan forty berths at once, so the console is denser and squarer
```

## Known Gaps

- Dark mode is not decided.
