---
version: alpha
name: Banca
description: Landing page of a fictional stock-and-sales app for street-market vendors, used on a phone behind the stall.
status: normative
colors:
  primary: "#2a3f73" # oklch(0.38 0.093 266) — the blue of the market tarpaulins, committed across the hero field
  on-primary: "#ffffff"
  background: "#f7f7f4" # oklch(0.98 0.004 106) — neutral, below the cream range
  text: "#1b2233"
  muted: "#4d5566"
  accent: "#b23a2e" # oklch(0.52 0.158 29) — price-tag red, only on prices in the product illustration
  border: "#dcdcd6"
typography:
  display-xl:
    fontFamily: Zilla Slab, Rockwell, serif
    fontSize: 64px
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Zilla Slab, Rockwell, serif
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.15
  body-md:
    fontFamily: Rethink Sans, system-ui, sans-serif
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.55
  label-md:
    fontFamily: Rethink Sans, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.3
rounded:
  sm: 6px
  lg: 16px
spacing:
  unit: 8px
  section: 120px
  gutter: 32px
motion:
  state-change:
    duration: 150ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)
  enter:
    duration: 420ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
  hero-field:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.lg}"
  hero-title:
    textColor: "{colors.on-primary}"
    typography: "{typography.display-xl}"
  section-title:
    textColor: "{colors.text}"
    typography: "{typography.headline-md}"
  button-primary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    typography: "{typography.label-md}"
    motion: "{motion.state-change}"
  product-shot:
    backgroundColor: "{colors.background}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
    motion: "{motion.enter}"
  price-tag:
    textColor: "{colors.accent}"
  caption:
    textColor: "{colors.muted}"
---

## Overview

Vendors decide in one scroll whether an app is worth trying between customers. The page commits to one color field — tarpaulin blue — and shows the actual product screen beside a claim made of the vendor's own numbers. Boldness 3: one committed color, an asymmetric hero, one entrance motion.

## Colors

Committed. `{colors.primary}` fills the hero field and the closing band; everything else sits on `{colors.background}` with `{colors.text}` and `{colors.muted}`. `{colors.accent}` appears only on prices inside the product illustration.

## Typography

- Zilla Slab — license: OFL-1.1 — files: fonts/zilla-slab/ — weights: 700
- Rethink Sans — license: OFL-1.1 — files: fonts/rethink-sans/ — weights: 400, 700

Slab display (`{typography.display-xl}`, `{typography.headline-md}`) echoes hand-painted stall signs; Rethink Sans for reading and buttons (`{typography.body-md}`, `{typography.label-md}`). Display ÷ body = 3.6.

## Layout

Asymmetric hero: 7 columns of claim on the blue field, 5 columns of product overlapping the field edge by 48 px. Sections every `{spacing.section}`, gutter `{spacing.gutter}`, `{spacing.unit}` grid. On phones the product follows the claim.

## Elevation & Depth

One elevation: the product shot overlaps the field and carries a 1 px border; no drop shadow.

## Shapes

`{rounded.lg}` on the field and product shot, `{rounded.sm}` on buttons.

## Motion & Micro-interaction

`{motion.enter}` once: the product shot rises 16 px and fades in on load. `{motion.state-change}` on buttons. With reduced motion the shot is simply present.

## Voice & Content Strategy

The vendor's words: "fechar o caixa", "fiado", "o que acabou". Numbers only from the pilot (see Known Gaps).

## Components

Hero field with claim and one action, product illustration built in the DOM (`inert`, described by one sentence), three-step "how it works" in a row, closing band with the same action.

## Do's and Don'ts

- Do keep `{colors.primary}` as the only field color, because the committed blue is what vendors remember from the stall.
- Don't use a stock photo of a market: the product screen is the proof.

## Direction

```yaml
mode: persuade
boldness: 3
density: regular
businessType: software
reference: the blue tarpaulin and hand-painted price boards of a street market
seed: 3307
divergenceAxis: personality
rejectedDefaults:
  - centered hero with a gradient headline and a laptop mockup
  - three icon feature cards
alternativesConsidered:
  - id: marketplace-showcase
    axis: interaction
    reason: a rotating banner sells many offers; this page sells one tool
```

## Known Gaps

- Pilot numbers (vendors, sales recorded) pending consent to publish.
- App store badges wait for the first release.
