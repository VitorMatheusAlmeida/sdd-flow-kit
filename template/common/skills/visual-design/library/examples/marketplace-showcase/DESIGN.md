---
version: alpha
name: Feira Viva
description: Marketplace of a fictional network of regional food producers — weekly boxes, farm visits and cooking workshops.
status: normative
colors:
  primary: "#b0174f" # oklch(0.49 0.185 7) — beet magenta, the network's market-stall banner
  on-primary: "#ffffff"
  secondary: "#ffb703" # oklch(0.83 0.171 80) — squash yellow
  on-secondary: "#1a1a1a"
  tertiary: "#0b3d91" # oklch(0.39 0.148 261) — enamel-plate blue
  on-tertiary: "#ffffff"
  background: "#ffffff"
  band: "#fff4d6"
  text: "#1a1a1a"
  muted: "#4f4f4f"
  border: "#e4e1da"
typography:
  display-xl:
    fontFamily: Bricolage Grotesque, system-ui, sans-serif
    fontSize: 72px
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Bricolage Grotesque, system-ui, sans-serif
    fontSize: 30px
    fontWeight: 800
    lineHeight: 1.1
  display-md:
    fontFamily: Bricolage Grotesque, system-ui, sans-serif
    fontSize: 44px
    fontWeight: 800
    lineHeight: 0.98
  title-sm:
    fontFamily: Figtree, system-ui, sans-serif
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.3
  lead-md:
    fontFamily: Figtree, system-ui, sans-serif
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.5
  meta-sm:
    fontFamily: Figtree, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
  body-md:
    fontFamily: Figtree, system-ui, sans-serif
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Figtree, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.25
rounded:
  md: 12px
  lg: 24px
  full: 999px
spacing:
  unit: 8px
  section: 96px
  gutter: 24px
motion:
  state-change:
    duration: 150ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)
  slide:
    duration: 480ms
    timingFunction: cubic-bezier(0.65, 0, 0.35, 1)
  stagger:
    duration: 360ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
    delay: 60ms
  banner-interval:
    duration: 6000ms
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
  banner-slide-a:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.lg}"
    motion: "{motion.slide}"
  banner-slide-b:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    rounded: "{rounded.lg}"
  banner-slide-c:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    rounded: "{rounded.lg}"
  banner-title:
    typography: "{typography.display-xl}"
  banner-control:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.full}"
    motion: "{motion.state-change}"
  rail-title:
    textColor: "{colors.text}"
    typography: "{typography.headline-md}"
  offer-card:
    backgroundColor: "{colors.background}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    motion: "{motion.stagger}"
  offer-meta:
    textColor: "{colors.muted}"
    typography: "{typography.meta-sm}"
  offer-title:
    typography: "{typography.title-sm}"
  banner-lead:
    typography: "{typography.lead-md}"
  banner-title-narrow:
    typography: "{typography.display-md}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    typography: "{typography.label-md}"
  section-band:
    backgroundColor: "{colors.band}"
---

## Overview

A weekly marketplace: people return to see what is in season, so the page must feel alive and still let them reach any offer in two moves. Boldness 4: a rotating banner in three full color fields, a showcase rail that clearly scrolls, cards that arrive in a short stagger — every motion with a pause or a reduced alternative.

## Colors

Full palette from produce: `{colors.primary}` beet, `{colors.secondary}` squash, `{colors.tertiary}` enamel blue — one per banner slide, never mixed inside a slide. Cards sit on `{colors.background}`; the "Esta semana" band uses `{colors.band}`; `{colors.muted}` for metadata.

## Typography

- Bricolage Grotesque — license: OFL-1.1 — files: fonts/bricolage-grotesque/ — weights: 800
- Figtree — license: OFL-1.1 — files: fonts/figtree/ — weights: 400, 700

Bricolage at 800 for banner and rail titles (`{typography.display-xl}`, `{typography.headline-md}`) — its ink traps read like hand-cut stall lettering; Figtree for cards and controls (`{typography.body-md}`, `{typography.label-md}`).

## Layout

Banner 1200 × 440 with controls inside its bottom edge; rails of cards 280 px wide with the next card visibly cut at the edge (scroll affordance) and prev/next buttons above. Sections every `{spacing.section}`, gutter `{spacing.gutter}`, `{spacing.unit}` grid.

## Elevation & Depth

Cards use a border; on hover they lift 4 px with the border darkening — no shadow.

## Shapes

`{rounded.lg}` banner, `{rounded.md}` cards, `{rounded.full}` buttons and controls.

## Motion & Micro-interaction

Banner advances every `{motion.banner-interval}` with `{motion.slide}`; it stops on hover, on focus inside, and with the visible pause button (WCAG 2.2.2). Rail cards enter with `{motion.stagger}` once. With reduced motion: no auto-advance (the pause button starts pressed), slides switch without movement, cards are simply present.

## Voice & Content Strategy

Producer and place first ("Sítio Boa Vista, Itapecerica"); prices with unit; dates of delivery, never "em breve".

## Components

Rotating banner (three slides, pause/play, previous/next, slide picker with current state), showcase rails with keyboard-operable scroll buttons, offer cards (illustration, producer, title, price, delivery day).

## Do's and Don'ts

- Do give the banner a visible pause and stop it on focus, because content that moves for more than five seconds must be stoppable.
- Do keep one color field per slide, because three colors at once turn the banner into noise.
- Don't hide the rail's scroll: the cut card and the buttons are the affordance.

## Direction

```yaml
mode: persuade
boldness: 4
density: regular
businessType: service
reference: the hand-painted banners and crates of a weekly farmers' market
seed: 4409
divergenceAxis: motion
rejectedDefaults:
  - static hero with a stock photo of vegetables and a search bar
  - uniform grid of identical product tiles with gray shadows
alternativesConsidered:
  - id: product-editorial
    axis: layout
    reason: one committed field and one action cannot show a weekly rotation of offers
```

## Known Gaps

- Producer photographs pending; cards use drawn illustrations meanwhile.
- Search and filters by city are not designed yet.
