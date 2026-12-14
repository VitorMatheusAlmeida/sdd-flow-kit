# Color

## Strategy before color

Pick the strategy first; it follows the boldness level ([boldness-scale.md](boldness-scale.md)).

| Strategy | What it means | Typical level |
|---|---|---|
| `restrained` | 90–95 % neutral; one accent under 3 % of the page outside the primary button | 1–2 |
| `committed` | one brand color carries sections and key surfaces | 2–3 |
| `full` | a palette of several roles, each used on purpose | 3–4 |
| `drenched` | whole sections or the page painted in brand color | 4–5 |

Zero accent is sterile; accent everywhere is a tell. Spend color boldness on one surface and keep the chrome neutral; content art brings its own color.

## Roles, not swatches

Name tokens by role (`primary`, `on-primary`, `secondary`, `accent`, `background`, `text`, `surface`, `muted`, `border`, `destructive`, `on-destructive`, `ring`) and describe the world in prose. The color of the primary action never goes to decoration. Information is never carried by color alone.

## Building a palette

- Build in **OKLCH**, store **hex** in `DESIGN.md` with the OKLCH source as a trailing comment.
- Take the hue from the product's meaning and its color world ([direction.md](direction.md#3-domain-exploration-before-any-value)), never from what the category usually uses.
- Ramps reduce chroma near white and near black; do not keep chroma constant across lightness.
- Tint borders, shadows and muted text toward the background hue. Never gray text on a colored background: use a darker or lighter tone of that color.
- Restrained parameters: label on accent ≥ 4.5:1, accent against background ≥ 3:1, roughly 60/30/10.
- Library palettes (`library/palettes.json`) are starting points with measured contrast; tune them to the domain, never ship one verbatim.

## Light and dark

Decided by the physical scene in `PRODUCT.md`, never by default. Dark is designed, not inverted: shadows fade, so depth moves to borders and surface steps; semantic colors lose a little saturation; keep one hue family.

## Contrast (WCAG 2.2 AA is the norm)

| Element | Minimum | Criterion |
|---|---|---|
| Body text | 4.5:1 | 1.4.3 |
| Large text (≥ 24 px, or ≥ 18.66 px bold) | 3:1 | 1.4.3 |
| Controls, icons that carry meaning, focus indicators | 3:1 against adjacent colors | 1.4.11 |

- Hover, active and focus states increase contrast, never reduce it.
- 7:1 is recommended for levels 1–2 and for `read` surfaces.
- APCA may be used as a complementary check (dark themes, large display type). It never approves what WCAG 2.2 AA fails.
- Contrast below AA is a blocking finding in the validator (component pairs) and in the scan (rendered text).

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
