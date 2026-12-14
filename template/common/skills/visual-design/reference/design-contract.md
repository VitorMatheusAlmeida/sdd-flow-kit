# Design contract

The visual decision lives in three files, each holding what the others do not. Nothing is written twice.

```text
constitution → Visual Identity   audience, primary task, visual principles and the reason of each,
                                 links to PRODUCT.md and DESIGN.md, amendment rule
PRODUCT.md                       positioning, tone, concrete reference, brand commitments,
                                 available evidence, do-not-invent, physical scene
DESIGN.md                        normative tokens + rationale, Direction, Surface Variants, Known Gaps
```

Agents read `DESIGN.md` for every value. The constitution says why; `PRODUCT.md` says for what world; `DESIGN.md` says exactly what.

## What is already true

| Situation | Action |
|---|---|
| `DESIGN.md` exists | Reuse its tokens. A new feature never adds a color, face, radius or duration without an amendment. |
| Legacy code, no `DESIGN.md` | **Document what exists first**: `extract-tokens.mjs` writes a `draft`; the person confirms it; only then decide refinement or redesign. |
| Brand commitments exist, nothing else | Record them in `PRODUCT.md`; the direction must keep them. |
| No authority to decide | Say so. Produce a draft without direction; do not invent a target. |

### Refinement or redesign

- **Refinement** keeps the identity: the same reference, palette roles and type pair; values are corrected (contrast, scale steps, spacing rhythm). It is an amendment with a minor version.
- **Redesign** replaces the identity: a new direction through [direction.md](direction.md), a major version of the Visual Identity section, and a migration note listing the screens that change.
- A redesign is never smuggled in as a refinement: if the reference, the primary color role or the type pair changes, it is a redesign.

## Extraction rules (legacy)

- Keep only what repeats **three or more times with the same intent**; two similar values with different purposes stay separate.
- Group near colors in OKLab; keep the most used member as the token and list the others with their counts.
- Everything undecided goes under **Known Gaps**. Agents MUST NOT invent values listed there.

## Amendments

A change to a token of a published (`status: normative`) `DESIGN.md` is an amendment of the constitution: bump the version of the Visual Identity section, write the reason, and list affected screens. Adding a token for a new need follows the same rule.

## Surface Variants

One `DESIGN.md` per product. When a surface speaks a dialect of the same identity — a denser staff console, a calmer documentation area, a louder campaign page — declare it under `Surface Variants`: the surface, its routes, the token paths that change and the reason. The scan applies a variant only on its declared routes. Never fork the contract into parallel files.

## Purpose gate

A style choice is allowed when `DESIGN.md` records why. When a choice matches a cluster in `library/clusters.json`, write a purpose line in **Do's and Don'ts**:

```markdown
- Do keep the dark canvas with one acid green (`cluster:dark-acid`): crews read the board before sunrise on deck.
```

The validator and the scan accept the pattern with that line and report it as waived. Access, truth and function rules are never waived.

## Direction block

`DESIGN.md` → `Direction` records `mode`, `boldness`, `density`, `businessType`, `reference`, `seed`, `divergenceAxis`, `rejectedDefaults` and `alternativesConsidered` (each discarded direction with its axis and the reason it lost). With `status: normative`, every field is required.

## Direction history

`.specify/memory/design-history.json` is versioned with the project. Every proposed direction is appended once the person decides:

```json
[{ "date": "2026-12-14", "seed": 418, "archetype": "reading-column", "concreteReference": "...",
   "divergenceAxis": "density", "status": "approved", "palettePrimary": "#1f4d3a", "typePair": "..." }]
```

The sampler skips the archetype and type pair of the last approved entry, so the next direction in the same project starts somewhere else.

## Validation

`node <skill>/scripts/validate-design-md.mjs DESIGN.md` — format rules, the kit profile, WCAG AA contrast of component pairs, font licenses, the Direction block and the purpose gate. Exit 0 is required before the constitution step closes.

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
