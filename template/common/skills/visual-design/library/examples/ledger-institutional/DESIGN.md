---
version: alpha
name: Fundação Arquivo do Vale
description: Institutional site of a fictional regional archive foundation — opening hours, collections, how to consult.
status: normative
colors:
  primary: "#1f4e79" # oklch(0.41 0.088 249) — archive-box blue
  on-primary: "#ffffff"
  background: "#fafaf7" # oklch(0.98 0.004 106) — catalog-card white, not cream
  text: "#1d2433" # oklch(0.25 0.03 262)
  muted: "#4a5466"
  border: "#d9dde3"
typography:
  display-lg:
    fontFamily: Source Serif 4, Georgia, serif
    fontSize: 44px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Source Serif 4, Georgia, serif
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.2
  title-sm:
    fontFamily: Source Serif 4, Georgia, serif
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
  body-sm:
    fontFamily: Libre Franklin, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: Libre Franklin, system-ui, sans-serif
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.6
  label-sm:
    fontFamily: Libre Franklin, system-ui, sans-serif
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  sm: 2px
  md: 4px
spacing:
  unit: 8px
  section: 96px
  gutter: 24px
motion:
  state-change:
    duration: 150ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
  heading:
    textColor: "{colors.text}"
    typography: "{typography.display-lg}"
  section-title:
    textColor: "{colors.text}"
    typography: "{typography.headline-md}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: "{spacing.unit}"
    typography: "{typography.label-sm}"
    motion: "{motion.state-change}"
  link:
    textColor: "{colors.primary}"
  meta:
    textColor: "{colors.muted}"
  entry-title:
    textColor: "{colors.text}"
    typography: "{typography.title-sm}"
  entry-text:
    typography: "{typography.body-sm}"
  card:
    backgroundColor: "{colors.background}"
    borderColor: "{colors.border}"
    rounded: "{rounded.sm}"
---

## Overview

A public institution that people visit to find something specific — opening hours, a collection, how to request a document. The page behaves like the archive's own catalog card: typed, ruled, unhurried. Boldness 1: the hierarchy is carried by type and space alone.

## Colors

Restrained. `{colors.background}` holds the whole page; `{colors.text}` is the ink; `{colors.muted}` for metadata; `{colors.border}` draws the card rules. `{colors.primary}` is the archive-box blue, used only for links and the one primary button.

## Typography

- Source Serif 4 — license: OFL-1.1 — files: fonts/source-serif-4/ — weights: 600
- Libre Franklin — license: OFL-1.1 — files: fonts/libre-franklin/ — weights: 400, 600

Serif for headings (`{typography.display-lg}`, `{typography.headline-md}`), sans for reading and labels (`{typography.body-md}`, `{typography.label-sm}`). h1 ÷ body = 2.4.

## Layout

One 12-column wrap at 1120 px, first fold 8 + 4 columns, body measure 36em (about 70 characters), sections separated by `{spacing.section}`, columns by `{spacing.gutter}`, everything on the `{spacing.unit}` grid. Airy density.

## Elevation & Depth

Borders only. No shadow anywhere.

## Shapes

`{rounded.sm}` on cards, `{rounded.md}` on buttons. Nothing round.

## Motion & Micro-interaction

`{motion.state-change}` on hover and press colors only. No entrance animation.

## Voice & Content Strategy

Short, factual, times and addresses first; the institution speaks in the first person plural.

## Components

One primary button per page ("Agendar consulta"). Cards are catalog entries: title, date range, one line of description, a rule below.

## Do's and Don'ts

- Do keep `{colors.primary}` for links and the single primary action, because the page has one thing to do.
- Don't add a hero image: the archive has no photography it may publish yet (see Known Gaps).

## Direction

```yaml
mode: read
boldness: 1
density: airy
businessType: place
reference: the typed catalog card of a municipal archive
seed: 1101
divergenceAxis: layout
rejectedDefaults:
  - full-width hero photo with a centered welcome line
  - three icon cards for mission, vision and values
alternativesConsidered:
  - id: product-editorial
    axis: layout
    reason: a persuasive hero delays the hours and the request form, which is what visitors came for
```

## Known Gaps

- Photography of the collections is pending authorization.
- Dark mode is not decided.
