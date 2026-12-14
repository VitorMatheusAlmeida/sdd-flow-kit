# Boldness scale and density

Boldness is how loudly the interface speaks; density is how much it fits. They are separate axes: a dashboard and a landing page can share a boldness level and still differ in density.

## Levels (measured on desktop, 1280 px or wider)

Each level is defined by four observable signals. A screen is at the level where most signals agree.

| Level | Name | h1 ÷ body size | Brand color area | Hero media | Motion |
|---|---|---|---|---|---|
| 1 | Sober | ≤ 2.5 | accent only, < 3 % outside the primary button | none, or a small functional image | state changes only |
| 2 | Composed | ≤ 3.5 | one committed color on a few surfaces | product image or a real screen | state changes + one gentle entrance |
| 3 | Expressive | 4–6 | committed color carries sections | a composed visual tied to the product | one orchestrated moment |
| 4 | Bold | 4–6 | full palette or a drenched section | rotating banner, carousel showcase or large photography | choreographed entrances, scroll-linked reveals allowed |
| 5 | Immersive | free | drenched | the work is the page (video, canvas, interactive scene) | scroll-choreographed narrative |

Measurements come from computed styles: the h1 size against the body paragraph size, the share of the page painted with a saturated background from `colors.primary` or `colors.secondary`, the kind of media in the first fold, and the number of running and scroll-linked animations.

## On mobile (390 px)

Titles drop to 40–50 % of their desktop size, so the size ratio no longer separates levels. On narrow screens the level shows through **color, media and form**: a level-4 page keeps its drenched sections and its banner; a level-1 page keeps its quiet palette. Judge the level on desktop and verify the mobile expression separately.

## Every level keeps the floor

Level 5 still keeps the DOM, focus order and reading order intact: the text exists as text, keyboard users reach every control, and a static variant exists for reduced motion, small screens and failed scripts.

## Density

| Density | Spacing base | Typical use |
|---|---|---|
| `compact` | 4 px steps, tight rows, 13–14 px secondary text | operations consoles, tables, staff tools |
| `regular` | 8 px steps | most products and documentation |
| `airy` | 8 px steps with large section gaps | persuasive pages, editorial reading, institutional sites |

Density is a decision in pixels repeated everywhere, not a mood. Empty space without structure is a defect at any density: on an institutional page a section more than 35 % empty warns and more than 50 % fails review.

## Mode limits

`operate` stays at 3 or below and `read` at 3 or below unless the Direction records a purpose line for `mode-boldness`; the validator warns otherwise.

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
