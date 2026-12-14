---
version: alpha
name:
description:
status: draft
omitted:
colors:
typography:
rounded:
spacing:
motion:
components:
---

<!--
Template of the kit profile of the open DESIGN.md format. It carries no values on purpose: every value
comes from the approved direction. Fill the frontmatter with tokens (hex colors with the OKLCH source as a
trailing comment), keep sections in this order, and list a section you skip under `omitted` with a reason.
Validate with: node <visual-design>/scripts/validate-design-md.mjs DESIGN.md
Audience and primary task live in the constitution; tone and positioning live in PRODUCT.md. Link, never copy.
-->

## Overview

One paragraph: what this interface must feel like for whom, tied to the concrete reference in Direction.

## Colors

The strategy (restrained, committed, full or drenched), what each role means and where it is never used.

## Typography

The pair and the role of each face. One line per family, in this exact shape:

- <Family> — license: <SPDX id> — files: <local path inside the project> — weights: <list>

## Layout

Grid, spacing rhythm, density, measure of reading text and what changes on narrow screens.

## Elevation & Depth

The single depth strategy (borders only, subtle shadows, layered shadows or surface shifts) and its steps.

## Shapes

Radius scale and which components use which step.

## Motion & Micro-interaction

One duration and one curve per role (state change, surface enter, surface exit), the frequency rule and the reduced-motion alternative.

## Voice & Content Strategy

How the interface speaks; link to PRODUCT.md for tone. Words to use and words to avoid.

## Components

What each component token means and the states every interactive component must show.

## Do's and Don'ts

Each item cites a token and gives its reason. A purpose line for a catalogued pattern names its code in backticks, for example `cluster:<id>`, followed by the reason tied to the brief.

## Direction

```yaml
mode:
boldness:
density:
businessType:
reference:
seed:
divergenceAxis:
rejectedDefaults:
alternativesConsidered:
```

## Surface Variants

Dialects of this same identity on declared surfaces; delete the block when there are none.

```yaml
variants:
```

## Known Gaps

What was not decided yet. Agents MUST NOT invent values for anything listed here.
