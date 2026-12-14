# DESIGN.md format (adapted)

> **Modification notice.** This file is adapted from the open DESIGN.md format specification, licensed under the Apache License 2.0 (source file, commit and hash in `provenance.json`). Changes by the sdd-flow-kit: condensed and reworded; the kit profile (YAML subset, Direction, Surface Variants, Known Gaps, stricter checks) added in the second part. The license text is in the kit's `THIRD_PARTY_NOTICES.md`.

## Part 1 — The open format (version `alpha`)

A `DESIGN.md` is a Markdown file that tells agents and people how an interface looks. It has two layers:

- **Tokens** — YAML frontmatter with normative values: `colors`, `typography`, `rounded`, `spacing`, `motion`, `components`, plus `version`, `name`, `description` and `omitted`.
- **Rationale** — Markdown sections that explain intent, usage and limits in prose.

### Sections, in this order

1. Overview
2. Colors
3. Typography
4. Layout
5. Elevation & Depth
6. Shapes
7. Motion & Micro-interaction
8. Voice & Content Strategy
9. Components
10. Do's and Don'ts

A section that does not apply is listed in `omitted` with its reason instead of being left out silently.

### Tokens

- **Colors** are hex values with role names (`primary`, `on-primary`, `background`, `surface`, `text`, `accent`, `border`, `destructive`, `ring`). The role goes in the token name; the world goes in the prose ("primary is the tar black of the hull").
- **Typography** tokens are maps: `fontFamily`, `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`.
- **Rounded** and **spacing** are dimension scales.
- **Motion** tokens are maps: `duration`, `timingFunction`, optional `delay`.
- **Components** map properties to values or to references.

### References

A value written as `{group.token}` points to another token, for example `backgroundColor: "{colors.primary}"`. A reference that resolves to nothing is an error.

### Consumers are tolerant

Consumers preserve unknown sections and report unknown keys as warnings. This is why the kit adds its own sections after section 10 instead of new frontmatter keys.

### Linter rules of the format

`broken-ref`, `contrast-ratio`, `missing-primary`, `missing-typography`, `missing-sections`, `section-order`, `duplicate-key`, `duplicate-section`, `orphaned-tokens`, `token-like-ignored`, `unknown-key`, `types`.

## Part 2 — Kit profile

A file valid under the profile is valid under the format.

- **YAML subset:** nested maps by indentation, scalars, quoted strings, lists of scalars or of flat maps, `#` comments. Anchors, aliases, tags, multi-line scalars and flow collections are rejected (`yaml-subset`).
- **Colors:** hex is normative; the OKLCH source goes in a trailing comment (`primary: "#1f4d3a" # oklch(0.38 0.06 160)`).
- **No remote values:** no `http`, `https` or protocol-relative URL in any value (`remote-url`).
- **Font licenses:** the Typography section lists each family as `- <Family> — license: <SPDX id> — files: <local path> — weights: <list>`; only self-hostable licenses (OFL-1.1, Apache-2.0, UFL-1.0, MIT, CC0-1.0) pass (`font-license`). System faces are exempt.
- **`status`:** `draft` while extracted or proposed; `normative` once approved. Normative files require a complete Direction block.
- **Contrast is an error,** not a warning: component text and background pairs and `on-*` pairs must reach WCAG 2.2 AA (4.5:1).
- **Kit sections,** after section 10, in this order when present:
  - `Direction` — one `yaml` block: `mode`, `boldness` (1–5), `density`, `businessType`, `reference`, `seed`, `divergenceAxis`, `rejectedDefaults`, `alternativesConsidered` (`id`, `axis`, `reason`).
  - `Surface Variants` — one `yaml` block with `variants`: `surface`, `routes`, `overrides` (token paths), `reason`.
  - `Known Gaps` — what was not decided; never invented.
- **Purpose lines:** a list item in Do's and Don'ts, Surface Variants or Direction that names a code in backticks (`cluster:<id>`, `mode-boldness`, a scan alert) and gives a reason of at least 20 characters.

### Validator

`node <skill>/scripts/validate-design-md.mjs DESIGN.md [--json]` reports, besides the format rules: `yaml-subset`, `remote-url`, `font-license`, `direction-block`, `cluster-without-reason`, `mode-boldness`. Exit code 0 means no errors (warnings allowed), 1 errors, 2 usage error. Each finding uses `location | rule ID | evidence | impact | minimum fix | validation`.
