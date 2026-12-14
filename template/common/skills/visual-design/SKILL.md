---
name: visual-design
description: Use when deciding, recording, building or reviewing the visual identity of a web or mobile interface — a new product or screen, a redesign, "it looks generic", "every AI screen looks the same", choosing palette, type pair, spacing, radius, depth or motion, picking how bold a landing page should be (from a sober institutional page to a marketplace with banners, carousels and choreographed animation), writing or validating DESIGN.md, extracting tokens from an existing codebase, or reviewing a screen against the project's identity and against generated-design clusters. Works offline; no network, CDN or remote font.
---

# visual-design

Decide the visual identity once, record it where code and agents read it, build from it, and keep it from drifting back to model defaults.

**Root cause this skill exists for:** generated interfaces repeat palette, type and composition because nothing in the project records a visual decision, so every session starts from the model's defaults. The cure is a persisted, reasoned decision — not a better list of forbidden styles.

**Scope:** visual direction, the design contract (`DESIGN.md`, `PRODUCT.md`, the Visual Identity section of the constitution), color, typography, layout and space, depth and shape, motion, imagery, interface writing and states, mobile visual rules, design review.

**Out of scope:** component architecture, data fetching, routing, state, security — those belong to the architecture skill of the stack. Code quality inside a function belongs to `clean-code`, the only skill this one depends on.

**Precedence:** law and accessibility (WCAG 2.2 AA) → explicit requirement → constitution and `DESIGN.md` → this skill → local convention. The brief wins over any catalogue in this skill, including when it asks for a catalogued pattern; the reason is then recorded.

**Offline by construction:** every rule, data file, archetype, font and script ships inside this folder. Nothing here fetches anything.

## Flow

```text
enter ──► direction ──► contract ──► build ──► review ──► learn
  │           │             │           │          │          │
  │           │             │           │          │          └─ corrections become class rules
  │           │             │           │          └─ critique first, then the scan
  │           │             │           └─ tokens only from DESIGN.md
  │           │             └─ constitution + PRODUCT.md + DESIGN.md, validated
  │           └─ brief, concrete reference, seeded roll, ≥ 2 directions + the usual
  └─ what is already true? existing DESIGN.md → reuse; legacy → extract first
```

1. **Enter.** Find what is already true before creating anything ([design-contract.md](reference/design-contract.md#what-is-already-true)). A `DESIGN.md` exists → reuse its tokens; a change to a published token is a constitution amendment. Legacy code without `DESIGN.md` → run `scripts/extract-tokens.mjs` and confirm the draft first. No direction and no way to ask → produce an explicitly labelled "draft without direction", never a deliverable.
2. **Direction.** Run the brief and the domain exploration, roll candidates with `scripts/roll-direction.mjs`, present at least two committed directions that diverge on a named axis plus "the usual", and approve one with the person ([direction.md](reference/direction.md), [boldness-scale.md](reference/boldness-scale.md)).
3. **Contract.** Write the Visual Identity section of the constitution, `PRODUCT.md` and `DESIGN.md` from `templates/`; render `scripts/render-specimen.mjs` to approve by eye; validate with `scripts/validate-design-md.mjs`; append the decision to `.specify/memory/design-history.json` ([design-contract.md](reference/design-contract.md), [design-md-spec.md](reference/design-md-spec.md)).
4. **Build.** Decide each main page with [page-anatomy.md](reference/page-anatomy.md) and the family recipe in [library/patterns](library/patterns/README.md) (frame, sections, component anatomy, motion map), then build. Use tokens only from `DESIGN.md`; apply the craft references: [color](reference/color.md), [typography](reference/typography.md), [layout and space](reference/layout-and-space.md), [motion](reference/motion.md), [imagery](reference/imagery.md), [writing and states](reference/ux-writing-and-states.md), [mobile](reference/mobile.md).
5. **Review.** Critique the design first, then read the scan of the walkthrough ([review-checklist.md](reference/review-checklist.md), [anti-patterns.md](reference/anti-patterns.md)).
6. **Learn.** Turn each correction into a class rule with its reason and the right destination ([learn.md](reference/learn.md)).

## Hard gates (never waived)

- **Access:** WCAG 2.2 AA contrast, visible and unobscured focus, 24 px targets, a pause for anything that moves for more than 5 s, a reduced-motion alternative for every animation.
- **Truth:** nothing invented — no testimonial, metric, customer logo, award or photo that the project does not have ([PRODUCT.md](templates/PRODUCT.md) lists the available evidence).
- **Function:** no dead control, no placebo button, content never depends on an animation to appear.
- **No copying:** never reproduce a product's brand, logo, name, imagery or recognizable token combination.

Everything else is style: allowed when `DESIGN.md` records the reason (the purpose gate), reported when it does not.

## Library

- `library/catalog.md` — eight kit-authored archetypes from boldness 1 to 5 across the four surface modes, each with `DESIGN.md`, an offline `preview.html`, local fonts and when to use or avoid it.
- `library/patterns/` — composition recipes for events, institutional, ERP, finance and task-board pages: frame, section sequence, component anatomy, motion map, responsive, variations and traps, distilled from measured pages.
- `library/palettes.json`, `library/type-pairs.json`, `library/font-licenses.json` — licensed starting points; never copied verbatim into a project.
- `library/clusters.json` — dated clusters where generated design converges; signals, not bans.
- `library/text-tells.pt-BR.json` — generated-text tells in Brazilian Portuguese.

## Scripts (Node 22+, no dependencies)

| Script | Purpose |
|---|---|
| `scripts/roll-direction.mjs` | Seeded candidates that diverge on a named axis and skip the last approved direction |
| `scripts/render-specimen.mjs` | Offline HTML specimen of a `DESIGN.md` |
| `scripts/validate-design-md.mjs` | Format and kit-profile validation, including the purpose gate for catalogued clusters |
| `scripts/extract-tokens.mjs` | Draft `DESIGN.md` from an existing codebase |

Provenance of every adapted rule and data file: [provenance.md](reference/provenance.md) and `provenance.json`.
