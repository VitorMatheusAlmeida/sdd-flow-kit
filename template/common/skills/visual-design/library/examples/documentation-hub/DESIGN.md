---
version: alpha
name: Cidade Aberta API
description: Developer documentation of a fictional municipal open-data API (bus lines, permits, budget).
status: normative
colors:
  primary: "#0f6e6e" # oklch(0.49 0.08 195) — teal of the city wayfinding signs
  on-primary: "#ffffff"
  background: "#ffffff"
  surface: "#f6f7f9"
  text: "#1c2430" # oklch(0.25 0.02 255)
  muted: "#5a6472"
  border: "#dde1e6"
  code-bg: "#f6f7f9"
typography:
  headline-lg:
    fontFamily: Chivo, system-ui, sans-serif
    fontSize: 34px
    fontWeight: 700
    lineHeight: 1.2
  headline-md:
    fontFamily: Chivo, system-ui, sans-serif
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.3
  body-md:
    fontFamily: Chivo, system-ui, sans-serif
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: Chivo, system-ui, sans-serif
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: Chivo, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.4
  code-sm:
    fontFamily: Chivo Mono, ui-monospace, monospace
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
rounded:
  sm: 4px
  md: 6px
spacing:
  unit: 8px
  sidebar: 264px
  gutter: 32px
motion:
  state-change:
    duration: 120ms
    timingFunction: ease-out
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
  sidebar:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    typography: "{typography.body-sm}"
  sidebar-link-active:
    textColor: "{colors.primary}"
    typography: "{typography.label-sm}"
  heading:
    textColor: "{colors.text}"
    typography: "{typography.headline-lg}"
  section-heading:
    textColor: "{colors.text}"
    typography: "{typography.headline-md}"
  code-block:
    backgroundColor: "{colors.code-bg}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    typography: "{typography.code-sm}"
  tab:
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    motion: "{motion.state-change}"
  tab-selected:
    textColor: "{colors.primary}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
---

## Overview

Developers arrive from a search with one question ("how do I list bus stops near a point?") and leave once it is answered. The page is a reference: findable, copyable, exact. Boldness 2 — the personality is in the wayfinding teal and the confident grotesk, nothing else.

## Colors

Restrained. `{colors.background}` page, `{colors.surface}` for sidebar, `{colors.code-bg}` for code, `{colors.border}` for rules. `{colors.primary}` marks the current page, the selected tab and links.

## Typography

- Chivo — license: OFL-1.1 — files: fonts/chivo/ — weights: 400, 700
- Chivo Mono — license: OFL-1.1 — files: fonts/chivo-mono/ — weights: 400

Chivo for prose and headings (`{typography.headline-lg}`, `{typography.headline-md}`, `{typography.body-md}`, `{typography.label-sm}`); Chivo Mono for code and parameter names (`{typography.code-sm}`).

## Layout

Sidebar of `{spacing.sidebar}`, content at 72ch, an on-page index at ≥ 1200 px. Gutter `{spacing.gutter}` on the `{spacing.unit}` grid. Below 900 px the sidebar becomes a disclosure at the top.

## Elevation & Depth

Borders only.

## Shapes

`{rounded.sm}` tabs and buttons, `{rounded.md}` code blocks.

## Motion & Micro-interaction

`{motion.state-change}` on tab and link color. Copy button confirms with text ("Copiado"), announced by a live region.

## Voice & Content Strategy

Second person, imperative ("Envie", "Use"); every endpoint page starts with what it returns; examples are runnable and use fictional data.

## Components

Sidebar navigation with current page, breadcrumb, endpoint header (method + path), parameter table, language tabs over code blocks with copy button, on-page index.

## Do's and Don'ts

- Do keep tabs as a real `tablist` with arrow-key movement, because developers switch language with the keyboard.
- Don't hide the current page in the sidebar behind a collapsed group.

## Direction

```yaml
mode: operate
boldness: 2
density: regular
businessType: software
reference: the city's printed bus-stop wayfinding signs
seed: 2311
divergenceAxis: interaction
rejectedDefaults:
  - dark code-editor theme for the whole page
  - neo-grotesk with a purple primary
alternativesConsidered:
  - id: reading-column
    axis: layout
    reason: a single essay column has no index for jumping between endpoints
```

## Known Gaps

- Search is not designed yet.
- Versioned docs (v1 and v2 side by side) undecided.
