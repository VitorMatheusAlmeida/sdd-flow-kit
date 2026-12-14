# Anti-patterns

Stable catalog of what makes an interface inaccessible, untrue, broken or generic. IDs are `VD-AP-NNN` and are never reused: a retired entry stays with `retired` and its reason.

## How to read an entry

- **class** — `access` (WCAG 2.2 or the kit floor), `truth` (nothing invented), `function` (nothing dead or hidden), `style` (taste). Only `style` accepts an exception through the purpose gate: a purpose line in `DESIGN.md` (Do's and Don'ts, Surface Variants or Direction) that names the code and gives a reason tied to the brief. Access, truth and function never accept one.
- **WCAG** — criterion and level. Only AA criteria and the explicit kit rules block; AAA criteria are advisory.
- **deterministic** — `yes` when the walkthrough screen scan decides it from measured facts (alert code given); `no` when the reading pass or the review decides it.
- **cluster** — a style trait is weak alone. Clusters (`library/clusters.json`) turn co-occurring traits into one finding.

Findings use the spec 002 format: `location | rule ID | evidence | impact | minimum fix | validation`.

## Access

### VD-AP-001 Text below AA contrast
- class `access` · WCAG 1.4.3 AA · deterministic `yes` · alert `contrast` · blocking
- evidence: computed text color against the painted background below 4.5:1, or below 3:1 at 24 px / 18.66 px bold
- impact: low-vision readers and anyone in sunlight lose the text
- minimum fix: darken or lighten the text token until the pair passes; never only for one screen

### VD-AP-002 Control boundary below 3:1
- class `access` · WCAG 1.4.11 AA · deterministic `yes` · alert `contrast` · blocking
- evidence: the only visual boundary of an input, toggle or icon button is below 3:1 against its surroundings
- impact: the control is not recognizable as a control
- minimum fix: a border or fill token at 3:1

### VD-AP-003 Focus invisible
- class `access` · WCAG 2.4.7 AA · deterministic `yes` · alert `focus-invisible` · blocking
- evidence: focusing the control changes no outline, shadow, background, border or underline
- impact: keyboard users lose their place
- minimum fix: a `:focus-visible` outline of 2 px with offset, in a color at 3:1

### VD-AP-004 Focus indicator below 3:1
- class `access` · WCAG 1.4.11 AA · deterministic `yes` · alert `focus-contrast` · blocking
- evidence: the indicator color is below 3:1 against the colors next to it
- impact: the focus exists but cannot be seen
- minimum fix: an indicator color measured against both the control and the page background

### VD-AP-005 Focused element covered
- class `access` · WCAG 2.4.11 AA · deterministic `yes` · alert `focus-covered` · blocking
- evidence: when focused, the control is entirely under a fixed or sticky element
- impact: keyboard users focus something they cannot see
- minimum fix: `scroll-padding` equal to the fixed header or footer height

### VD-AP-006 Thin focus indicator
- class `access` · WCAG 2.4.13 AAA · deterministic `yes` · alert `focus-thin` · advisory
- evidence: indicator thinner than 2 px
- impact: harder to spot on dense screens
- minimum fix: 2 px

### VD-AP-007 Moving media without pause
- class `access` · WCAG 2.2.2 A · deterministic `yes` · alert `media-no-pause` · blocking
- evidence: autoplaying video, loop or rotating banner running more than 5 s without its own pause control
- impact: distraction, vestibular discomfort, no way to read
- minimum fix: a visible pause next to the media; stop on hover and on focus inside

### VD-AP-008 Motion without a reduced alternative
- class `access` · kit rule (2.3.3 is AAA) · deterministic `yes` · alert `motion-no-reduced` · blocking
- evidence: keyframes, running animations or scroll-linked motion and no `prefers-reduced-motion` rule
- impact: vestibular disorders; the kit treats it as a floor at every boldness level
- minimum fix: a `reduce` block that removes movement and keeps the content in place

### VD-AP-009 Target under 24 px
- class `access` · WCAG 2.5.8 AA · deterministic `yes` · alert `small-target` · blocking
- evidence: an interactive element smaller than 24 × 24 px with no spacing compensation (links inside text are exempt)
- impact: missed taps and clicks
- minimum fix: grow the hit area with padding or spacing

### VD-AP-010 Touch target under 44 px
- class `access` · WCAG 2.5.5 AAA · deterministic `yes` · alert `small-target` · advisory
- evidence: under 44 px on a touch width
- impact: slower, error-prone use on phones
- minimum fix: 44 px hit area on touch widths

### VD-AP-011 Form text under 16 px on touch widths
- class `access` · kit rule · deterministic `yes` · alert `input-under-16` · advisory
- evidence: input, select or textarea under 16 px below 768 px
- impact: mobile browsers zoom the page on focus
- minimum fix: 16 px in form fields

### VD-AP-012 Icon-only control without a name
- class `access` · WCAG 4.1.2 A · deterministic `yes` · alert `icon-no-name` · blocking
- evidence: a button or link with only an icon and no `aria-label`, `aria-labelledby` or visible text
- impact: screen readers announce "button"
- minimum fix: an accessible name that says the action

## Function

### VD-AP-013 Content hidden until a script or scroll runs
- class `function` · deterministic `yes` · alert `content-hidden` · blocking
- evidence: text still at opacity 0 after load and a full scroll
- impact: blank sections when the script fails, for crawlers, for reduced motion
- minimum fix: visible by default; the reveal only adds movement when the script runs

### VD-AP-014 Dead or placebo control
- class `function` · deterministic `no` (reading pass)
- evidence: a button, link, tab or filter that does nothing or pretends to (fake "loading", decorative chevron)
- impact: broken trust; wasted taps
- minimum fix: wire it or remove it

### VD-AP-015 Carousel without affordance or keyboard
- class `function` · deterministic `no`
- evidence: horizontal set with no visible cut item or buttons, or unreachable by keyboard; essential action hidden in it
- impact: content nobody finds
- minimum fix: cut the next item at the edge, add previous/next buttons, arrow keys on the focused list

## Truth

### VD-AP-016 Invented proof
- class `truth` · deterministic `no` · text tell `invented-proof`
- evidence: testimonials, logos, counts, awards or quotes absent from `PRODUCT.md` available evidence, or listed under do-not-invent
- impact: false claims; legal and trust risk
- minimum fix: remove, or leave the slot empty and list it in Known Gaps

### VD-AP-017 Fake urgency or scarcity
- class `truth` · deterministic `no` · text tell `fake-urgency`
- evidence: countdown, "last spots" or "today only" without a real limit
- impact: manipulation
- minimum fix: show the real deadline or quantity, or nothing

## Style (purpose gate)

### VD-AP-018 Font outside the contract
- class `style` · deterministic `yes` · alert `design-font`
- evidence: a family with at least 2 % of the text that is not in `typography`
- impact: the identity drifts screen by screen
- minimum fix: use a declared family, or declare it with its license

### VD-AP-019 Color outside the palette
- class `style` · deterministic `yes` · alert `design-color` · blocking when `colors` exists
- evidence: a text or background color farther than ΔE 0.02 (OKLab) from every color token
- impact: one-off colors accumulate into a second, accidental palette
- minimum fix: use the token, or add the color with its role

### VD-AP-020 Radius, size or motion outside the scales
- class `style` · deterministic `yes` · alerts `design-radius`, `design-size`, `design-motion`
- evidence: values used repeatedly that no token declares (durations of one frame and 0 ms ignored)
- impact: near-duplicates (6, 7, 8 px) that read as carelessness
- minimum fix: snap to the scale, or extend the scale on purpose

### VD-AP-021 Measure out of range
- class `style` · deterministic `yes` · alert `measure`
- evidence: body text outside 45–75 characters per line (read mode: 60–75); titles and interface labels are exempt
- impact: tiring reading
- minimum fix: `max-width` in `ch` on the text column

### VD-AP-022 Boldness drift
- class `style` · deterministic `yes` · alert `boldness-drift`
- evidence: on desktop, most of the four level signals (h1 ÷ body, brand area, hero media, motion) exclude the level in Direction
- impact: the product speaks louder or quieter than decided
- minimum fix: bring the screen back, or record the new level and its reason in Direction

### VD-AP-023 Warm paper and serif cluster
- class `style` · deterministic `yes` · alert `cluster:warm-paper-serif`
- evidence: cream background, serif display and terracotta accent together
- impact: the most common generated "tasteful" look; no relation to the product
- minimum fix: tie it to the physical scene in a purpose line, or change two of the traits

### VD-AP-024 Dark acid cluster
- class `style` · deterministic `yes` · alert `cluster:dark-acid`
- evidence: near-black background, acid green or orange accent, glows
- impact: generic developer-tool look
- minimum fix: purpose line or change two traits

### VD-AP-025 Newspaper grid cluster
- class `style` · deterministic `yes` · alert `cluster:newspaper-grid`
- evidence: zero radius, mono labels and serif display together
- impact: borrowed editorial costume
- minimum fix: purpose line or change two traits

### VD-AP-026 SaaS card kit cluster
- class `style` · deterministic `yes` · alert `cluster:saas-card-kit`
- evidence: uniform 8 px+ radius, faint gray shadows, decorative gradients, a default sans
- impact: interchangeable with every template
- minimum fix: purpose line or change two traits

### VD-AP-027 Template chrome cluster
- class `style` · deterministic `yes` · alert `cluster:template-chrome`
- evidence: tinted near-black text, tracked uppercase eyebrows, mono labels, middle-dot metadata, arrows on actions
- impact: decoration that signals "designed" without saying anything
- minimum fix: purpose line or remove three of the traits; keep one arrow style only on actions that go elsewhere

### VD-AP-028 Violet gradient hero cluster
- class `style` · deterministic `yes` · alert `cluster:violet-gradient-hero`
- evidence: violet primary, decorative gradient, centered hero without media
- impact: the default generated landing page
- minimum fix: purpose line or change two traits

### VD-AP-029 Flat hierarchy
- class `style` · deterministic `no`
- evidence: no size step of at least 1.25× and no weight contrast of at least 200 between levels
- impact: everything reads at the same volume
- minimum fix: one clear step per level; the weight value itself is the contract's choice

### VD-AP-030 Mixed icon styles
- class `style` · deterministic `no`
- evidence: more than one icon set, stroke or size per level on a screen
- impact: visual noise
- minimum fix: one library, one stroke, one size per level, recorded in the contract

### VD-AP-031 Bento without a content reason
- class `style` · deterministic `no`
- evidence: a mosaic of tiles whose contents have the same size and weight
- impact: layout pretending to be content
- minimum fix: a plain grid or list; bento only for genuinely different sizes

### VD-AP-032 Sparse section
- class `style` · deterministic `no`
- evidence: on institutional pages, a section more than 35 % empty warns, more than 50 % fails review
- impact: emptiness without structure reads as missing content
- minimum fix: tighten the section or give the space a structure (rule, column, figure)

### VD-AP-033 Card hover with scale and shadow together
- class `style` · deterministic `no`
- evidence: frequent lists that scale and add a shadow on hover
- impact: jitter while scanning with the cursor
- minimum fix: color only (≤ 150 ms) in frequent lists; at most 2 px lift on linked cards

### VD-AP-034 Generated-text cluster
- class `style` · deterministic `no` · list `library/text-tells.pt-BR.json`
- evidence: three or more kinds of text tells on one screen
- impact: copy that any competitor could sign
- minimum fix: rewrite with facts from `PRODUCT.md`; read it aloud; avoid overcorrection

## Contract

### VD-AP-035 No design contract
- class `—` · deterministic `yes` · alert `no-design-contract` · advisory
- evidence: no `DESIGN.md` at the project root
- impact: only access, truth and function rules can run; identity drift goes unmeasured
- minimum fix: run the direction step and write `DESIGN.md`

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
