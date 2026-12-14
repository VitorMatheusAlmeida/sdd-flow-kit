---
version: alpha
name: Painel de Perdas
description: Operations console of a fictional water utility that tracks pressure drops and leak alerts per district.
status: normative
colors:
  primary: "#0a5c8a" # oklch(0.45 0.103 241) — pipe-map blue, selection and the one primary action
  on-primary: "#ffffff"
  background: "#f5f7f8"
  surface: "#ffffff"
  text: "#17212b" # oklch(0.24 0.02 250)
  muted: "#55616d"
  border: "#d5dbe0"
  selected: "#e2edf4"
  ok: "#1e7a46"
  warn: "#8a5a00"
  critical: "#b42318"
typography:
  title-md:
    fontFamily: IBM Plex Sans, system-ui, sans-serif
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
  body-sm:
    fontFamily: IBM Plex Sans, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  label-sm:
    fontFamily: IBM Plex Sans, system-ui, sans-serif
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.3
  data-sm:
    fontFamily: IBM Plex Mono, ui-monospace, monospace
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
rounded:
  sm: 4px
  md: 6px
spacing:
  unit: 4px
  row: 36px
  gutter: 16px
motion:
  state-change:
    duration: 100ms
    timingFunction: ease-out
components:
  shell:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body-sm}"
  panel:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
  heading:
    textColor: "{colors.text}"
    typography: "{typography.title-md}"
  column-header:
    textColor: "{colors.muted}"
    typography: "{typography.label-sm}"
  cell-number:
    textColor: "{colors.text}"
    typography: "{typography.data-sm}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: "{spacing.unit}"
    motion: "{motion.state-change}"
  rail-item-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.primary}"
  status-ok:
    textColor: "{colors.ok}"
  status-warn:
    textColor: "{colors.warn}"
  status-critical:
    textColor: "{colors.critical}"
---

## Overview

Operators keep this console open for a whole shift and act on it: acknowledge an alert, dispatch a crew. Boldness 2 means precision, not decoration — aligned numbers, status that reads without color, one action per row.

## Colors

Restrained with semantic status. `{colors.background}` shell, `{colors.surface}` panels, `{colors.border}` rules. Status colors `{colors.ok}`, `{colors.warn}`, `{colors.critical}` always come with an icon shape and a word. `{colors.primary}` marks selection and the primary action.

## Typography

- IBM Plex Sans — license: OFL-1.1 — files: fonts/ibm-plex-sans/ — weights: 400, 600
- IBM Plex Mono — license: OFL-1.1 — files: fonts/ibm-plex-mono/ — weights: 400

Plex Sans for interface text (`{typography.title-md}`, `{typography.body-sm}`, `{typography.label-sm}`); Plex Mono only for measured values (`{typography.data-sm}`), so digits align in columns.

## Layout

Top bar, a district filter rail of 240 px and the alert table. Rows of `{spacing.row}`, gutters of `{spacing.gutter}`, everything on the `{spacing.unit}` grid. Compact density; the table scrolls inside its panel with a sticky header.

## Elevation & Depth

Borders only; the sticky header gets a 1 px border, not a shadow.

## Shapes

`{rounded.sm}` controls, `{rounded.md}` panels.

## Motion & Micro-interaction

`{motion.state-change}` on hover, selection and acknowledge. New alerts do not animate in; the count in the tab title changes.

## Voice & Content Strategy

Verbs on buttons ("Reconhecer", "Despachar equipe"); values with units; times in 24 h with seconds for alerts.

## Components

Alert table (status, district, sensor, pressure, drop, since, action), filter rail with counts, detail drawer for one alert.

## Do's and Don'ts

- Do pair every status color with an icon and a word, because operators scan for severity and some read without color.
- Don't add KPI cards above the table: the table is the overview.

## Direction

```yaml
mode: operate
boldness: 2
density: compact
businessType: software
reference: the paper shift log of a pumping station control room
seed: 2207
divergenceAxis: layout
rejectedDefaults:
  - four KPI cards with green and red deltas above a line chart
  - sidebar with icons and a gradient logo
alternativesConsidered:
  - id: documentation-hub
    axis: interaction
    reason: tabbed reading navigation slows the scan-and-act loop of a shift
```

## Known Gaps

- Map view of districts is not designed yet.
- Night-shift dark theme pending a test with operators.
