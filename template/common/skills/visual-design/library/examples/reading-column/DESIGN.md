---
version: alpha
name: Caderno de Campo
description: Long-form field notes of a fictional river ecology research group, one essay per page.
status: normative
colors:
  primary: "#7a2e2e" # oklch(0.42 0.1 22) — field-notebook oxblood, links only
  background: "#ffffff"
  text: "#1c1f24" # oklch(0.23 0.01 260)
  muted: "#545b66"
  rule: "#e3e5e8"
typography:
  display-lg:
    fontFamily: Literata, Georgia, serif
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.15
  body-lg:
    fontFamily: Literata, Georgia, serif
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.65
  body-md:
    fontFamily: Literata, Georgia, serif
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.65
  note-sm:
    fontFamily: Literata, Georgia, serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: Figtree, system-ui, sans-serif
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  sm: 4px
spacing:
  unit: 8px
  paragraph: 24px
  section: 64px
motion:
  state-change:
    duration: 120ms
    timingFunction: ease-out
components:
  article:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body-lg}"
  title:
    textColor: "{colors.text}"
    typography: "{typography.display-lg}"
  link:
    textColor: "{colors.primary}"
    motion: "{motion.state-change}"
  footnote:
    textColor: "{colors.muted}"
    typography: "{typography.note-sm}"
    borderColor: "{colors.rule}"
  byline:
    textColor: "{colors.muted}"
    typography: "{typography.label-sm}"
  figure:
    rounded: "{rounded.sm}"
    backgroundColor: "{colors.rule}"
  article-narrow:
    typography: "{typography.body-md}"
---

## Overview

An essay is read top to bottom by someone who chose to read it. Everything that is not the text gets out of the way: one column, a serif made for screens, footnotes that return the reader to the exact line. Boldness 1.

## Colors

Restrained. `{colors.text}` on `{colors.background}` (16.5:1); `{colors.muted}` for byline and notes; `{colors.rule}` for the footnote rule; `{colors.primary}` only on links.

## Typography

- Literata — license: OFL-1.1 — files: fonts/literata/ — weights: 400, 600
- Figtree — license: OFL-1.1 — files: fonts/figtree/ — weights: 600

Literata carries title, text and notes (`{typography.display-lg}`, `{typography.body-lg}`, `{typography.note-sm}`); Figtree only for the byline and navigation (`{typography.label-sm}`). Measure 66ch.

## Layout

One centered column of 66ch; figures may break out to 840 px. Paragraphs separated by `{spacing.paragraph}`, sections by `{spacing.section}`, on the `{spacing.unit}` grid.

## Elevation & Depth

None. The footnote rule is the only line.

## Shapes

`{rounded.sm}` on figures only.

## Motion & Micro-interaction

`{motion.state-change}` on link underline color. Nothing else moves.

## Voice & Content Strategy

First person plural of the research group; dates and places exact; every claim with a number links to its note.

## Components

Title, byline with date and reading time, article body, numbered footnote references that link to the notes and back.

## Do's and Don'ts

- Do keep the article column at 66ch, because the reader stays for twenty minutes.
- Don't add a sidebar or sticky share bar: nothing should compete with the text.

## Direction

```yaml
mode: read
boldness: 1
density: regular
businessType: publication
reference: a bound field notebook with numbered margin notes
seed: 1203
divergenceAxis: density
rejectedDefaults:
  - card grid of posts with cover images
  - sans-serif body in gray on white
alternativesConsidered:
  - id: documentation-hub
    axis: layout
    reason: a sidebar index fits reference material, not an essay read in one sitting
```

## Known Gaps

- Dark mode for night reading is not decided.
- Field photographs need captions and alt text from the authors.
