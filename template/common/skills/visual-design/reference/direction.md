# Direction

How a visual direction is found, proposed and approved. The output is one approved direction and the alternatives it beat, both recorded.

**A specific reference is a point; an adjective is a region.** "Modern and clean" describes every generated interface. "The chalk tide board at the harbor master's office" describes one.

## 1. What is already true

Decide before creating ([design-contract.md](design-contract.md#what-is-already-true)): redesign of an existing identity, an established world (brand commitments exist), an incomplete brand, or no authority at all. A new section on an existing surface **inherits** that surface's identity.

## 2. Brief

Ask two or three questions per mode, never about CSS values and never proposing a visual inside the question. Start with a one-line design reading: page type, audience, register, axes.

| Field | Content | Stored in |
|---|---|---|
| `audience` | the person in a real scene: where they are, what they did five minutes ago | constitution |
| `primaryTask` | the verb | constitution |
| `tone` | words that mean something, each with what it rules out | `PRODUCT.md` |
| `concreteReference` | an object, system or ritual from the product's own world; **MUST NOT be a site, a brand or an adjective** | `PRODUCT.md` + `Direction.reference` |
| `mode` | `persuade`, `operate`, `read`, `experience` | `Direction` |
| `boldness` | 1–5 ([boldness-scale.md](boldness-scale.md)) | `Direction` |
| `density` | `compact`, `regular`, `airy` | `Direction` |
| `businessType` | optional: `software`, `game`, `hardware`, `physical-product`, `service`, `place`, `publication` | `Direction` |
| `antiReferences` | what it must not look like | `Direction.rejectedDefaults` |

Each field lives in exactly one file. Negative constraints of the brief ("no hype") remove devices, not energy.

## 3. Domain exploration (before any value)

- **Domain:** at least five concepts from the product's world.
- **Color world:** at least five colors that exist naturally in that world (the harbor: tar, rope, signal orange, wet slate, chalk).
- **Signature:** one element that could only exist in this product.
- **Defaults to reject:** three obvious choices — visual and structural — named so they can be avoided, each with its alternative.
- **Test:** with the product name removed, can a stranger tell what it is for?

Candidate worlds come from at least three material families. The category's rut is off the list. In `operate` and `read`, never derive the world from the tools the audience already uses.

## 4. Roll

```text
node <skill>/scripts/roll-direction.mjs --mode read --boldness 2 --density regular --business place
```

The sampler is seeded and reproducible. It filters archetypes by mode, boldness (± 1) and business type, skips the archetype and type pair of the last approved direction in `.specify/memory/design-history.json`, and returns candidates that differ on a named axis, each with a palette strategy, a hue band, a primary candidate and a self-hostable type pair, plus "the usual". `relaxed: true` means the catalog had too few exact matches and mode, boldness or business type were loosened: say so when presenting. `typePair.fontFiles` gives the folder, inside `library/`, that ships each family; copy it (with its `OFL.txt`) into the project. `null` means the kit has no file for it: offline, use the pair of an archetype that ships one, or ask the person to add the files. The candidates are starting points: tune them to the domain exploration; never copy a library palette verbatim.

## 5. Propose

Present at least two **committed** directions and **the usual**:

| Output | What it is |
|---|---|
| `committed` | the direction the agent would defend |
| `strongest-alternative` | a different committed answer, diverging on a named axis: `layout`, `density`, `personality`, `motion` or `interaction` |
| `the-usual` | the category default done well — offered so the person can see what is avoided, **never recommended** |

Each committed direction is a six-block contract. "If it sounds like a mood, it is not decided."

1. **Thesis** — one sentence of what the interface argues.
2. **Own world** — the concrete reference and what it lends (material, color, rhythm, one gesture).
3. **Story** — the order in which the page reveals itself: the section sequence, started from the family recipe in [library/patterns](../library/patterns/README.md) and changed where the brief asks.
4. **First fold** — what is on screen before any scroll, as an ASCII wireframe.
5. **Form** — palette (4–6 named colors in hex), type pair with roles, scale, spacing, radius, depth strategy, motion per role, and the component anatomy of the repeated item (card, row, column) — see [page-anatomy.md](page-anatomy.md).
6. **Finish** — the one place where boldness is spent; everything else stays quiet.

Then run the **two passes**: write the compact plan, re-read it against the brief and apply the **self-similarity test** — "would a similar request from someone else land here?" Whatever lands on a pattern gets revised, saying what changed and why. Check every proposal against `library/clusters.json`; a match needs a reason tied to the brief, or a different choice.

## 6. Approve and record

The person approves one direction. Record it in the contract ([design-contract.md](design-contract.md)), including `seed`, `divergenceAxis` and `alternativesConsidered` (each discarded direction with the reason it lost), and append every proposed direction to the history with `approved` or `discarded`.

## Modes

| Mode | The opening | The world lends | Boldness |
|---|---|---|---|
| `persuade` | shows the action in the form it works and proves something only this product proves | the whole page | 2–5 |
| `operate` | the task, immediately | type, palette, density and one signature movement — never layout, navigation or controls | ≤ 3 unless a reason is recorded |
| `read` | the reader's question | the frame; the column stays calm (60–75 characters, ~16 px body, mono only for code) | 1–3; above 3 only for a visual essay |
| `experience` | the work itself, from the first fold | everything | 3–5 |

Operate tells: stock dashboard shell, scaffold sidebar, invented numbers with deltas, filler feeds, charts without a question, placeholder empty and loading states.

## Tuning moves

- **+1 (bolder):** a sovereign scope for the bold idea, built from the system's own vocabulary; it must survive the skeleton test (still reads with images removed).
- **−1 (quieter):** restraint that keeps a point of view.
- **Simplify:** remove one accessory before shipping.
- **Level 5:** propose two or three options with their cost before coding; progressive enhancement and a static variant are mandatory ([motion.md](motion.md#level-5)).

## Never

- Clone a popular product or copy code, text, imagery or a signature effect from a reference.
- Present a direction without its reason tied to the brief.
- Spend the freedom of an axis the brief left open on a catalogued cluster.

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
