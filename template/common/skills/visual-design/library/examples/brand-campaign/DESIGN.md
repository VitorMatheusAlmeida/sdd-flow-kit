---
version: alpha
name: Julho de Bicicleta
description: One-month campaign of a fictional city hall inviting residents to commute by bike in July, with routes and weekend rides.
status: normative
colors:
  primary: "#f2c14e" # oklch(0.83 0.141 85) — bike-lane yellow
  on-primary: "#12355b"
  background: "#12355b" # oklch(0.33 0.079 253) — night-asphalt blue, drenches the whole page
  text: "#fdf6e3"
  muted: "#c9d4e3"
  rule: "#2d5079"
typography:
  display-xxl:
    fontFamily: Anybody, Impact, sans-serif
    fontSize: 120px
    fontWeight: 900
    lineHeight: 0.85
    letterSpacing: -0.01em
  display-lg:
    fontFamily: Anybody, Impact, sans-serif
    fontSize: 72px
    fontWeight: 900
    lineHeight: 0.9
  body-lg:
    fontFamily: Onest, system-ui, sans-serif
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: Onest, system-ui, sans-serif
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
  caption-sm:
    fontFamily: Onest, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.4
  label-md:
    fontFamily: Onest, system-ui, sans-serif
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.25
rounded:
  none: 0px
  full: 999px
spacing:
  unit: 8px
  section: 160px
  gutter: 32px
motion:
  state-change:
    duration: 150ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)
  reveal:
    duration: 600ms # time fallback; on the web the progress is scroll-linked (see Motion)
    timingFunction: linear
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body-lg}"
  headline:
    textColor: "{colors.primary}"
    typography: "{typography.display-xxl}"
  section-headline:
    textColor: "{colors.primary}"
    typography: "{typography.display-lg}"
    motion: "{motion.reveal}"
  lane-stripe:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.none}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    typography: "{typography.label-md}"
    motion: "{motion.state-change}"
  caption:
    textColor: "{colors.muted}"
    typography: "{typography.caption-sm}"
  page-narrow:
    typography: "{typography.body-md}"
  divider:
    borderColor: "{colors.rule}"
---

## Overview

A campaign has one month and one message: ride in July. It is seen on phones from a bus stop poster's QR code and must be unmistakable in one glance. Boldness 4: the page is drenched in asphalt blue, the display type is oversized and wide like road paint, and section headlines slide in with the scroll like lane markings passing under the wheel.

## Colors

Drenched. `{colors.background}` covers every surface; `{colors.primary}` is the only accent (headlines, lane stripes, the button); `{colors.text}` for reading; `{colors.muted}` for dates and captions; `{colors.rule}` for dividers.

## Typography

- Anybody — license: OFL-1.1 — files: fonts/anybody/ — weights: 900
- Onest — license: OFL-1.1 — files: fonts/onest/ — weights: 400, 700

Anybody at 900 and expanded width for `{typography.display-xxl}` and `{typography.display-lg}` — road-paint letters; Onest for reading and the button (`{typography.body-lg}`, `{typography.label-md}`). Display ÷ body = 6 on desktop, 3.5 on phones (fluid).

## Layout

Full-bleed sections of `{spacing.section}`, text on a 6-column offset, lane stripes running edge to edge between sections. Gutter `{spacing.gutter}`, `{spacing.unit}` grid.

## Elevation & Depth

Flat. Depth comes from the scale jump between display and body.

## Shapes

`{rounded.none}` on stripes and blocks, `{rounded.full}` only on the button.

## Motion & Micro-interaction

`{motion.reveal}`: section headlines translate 12 vw → 0 and fade in, linked to scroll (`animation-timeline: view()`, range `entry 0% cover 35%`), only where supported and only without reduced motion — otherwise they are simply in place. `{motion.state-change}` on the button. Nothing loops.

## Voice & Content Strategy

Imperative, second person, short ("Pedala em julho"). Dates and places exact; no claims of impact the city has not measured.

## Components

Oversized headline with dates, lane stripe dividers, three ride sections (route, date, distance), one button "Inscrever no passeio" repeated at the end.

## Do's and Don'ts

- Do keep the page drenched in `{colors.background}`, because the campaign must look like the poster people scanned.
- Don't add a second accent color; yellow on blue is the whole identity.
- Don't hide content behind the reveal: without support or with reduced motion every headline is already visible.

## Direction

```yaml
mode: persuade
boldness: 4
density: airy
businessType: service
reference: yellow bike-lane paint on dark asphalt at night
seed: 4513
divergenceAxis: personality
rejectedDefaults:
  - white page with a stock photo of smiling cyclists and a green leaf icon
  - card grid of benefits with emoji icons
alternativesConsidered:
  - id: immersive-story
    axis: motion
    reason: a pinned scroll narrative is too slow for a QR scan at a bus stop
```

## Known Gaps

- Route maps are pending from the transit department.
- Sign-up form lives on the city's services portal, outside this page.
