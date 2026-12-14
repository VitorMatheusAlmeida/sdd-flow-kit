# Provenance

Where the rules of this skill came from, and how conflicting sources were resolved. The machine-readable record (file, source file, commit, SHA-256, license, transformation) is `provenance.json`; this page is the readable summary. The skill never fetches rules or data from the network: everything below was read once at a pinned commit, rewritten and shipped.

## Rule families and their sources

| Family | Adapted from | Transformation |
|---|---|---|
| DESIGN.md format, sections, validator rules | the open DESIGN.md format (Apache-2.0) | condensed; kit profile added (YAML subset, Direction, Surface Variants, Known Gaps, stricter checks) |
| Direction: concrete reference, several directions on named axes, seeded roll, history | frontend design skill (Apache-2.0), a taste skill, a prototyping skill, a domain-first interface skill (MIT) | consolidated into five pieces (C2) |
| Boldness scale and density | an anti-slop rule set (MIT), a bolder/quieter reference (Apache-2.0), a UI/UX data skill (MIT) | four observable signals per level instead of adjectives (C6) |
| Color, typography, layout, motion | an audit-and-polish design skill (Apache-2.0), a taste skill, a motion skill set (MIT) | values left to the contract; rules kept only when verifiable |
| Palettes and type pairs | a taste skill library (MIT) | third-party sightings removed; contrast measured; only self-hostable pairs kept |
| Font licenses | a UI/UX data skill, from the open font repository metadata at a pinned revision (MIT) | kept as a local lookup table |
| Clusters and anti-patterns | frontend design skill, detector rules (Apache-2.0), interface and text tell lists (MIT) | turned into dated cluster data with a purpose gate (C1, C3) |
| Writing and states | web interface guidelines, a UI/UX data skill (MIT), a clarity reference (Apache-2.0) | pt-BR text tells recalibrated (C8) |
| Review | a critique rubric (Apache-2.0), a worst-case review skill (MIT) | critique first, detector second |
| Page anatomy and composition patterns | kit-authored from measurements of public pages (sections, components, motion) at 1440 and 390 px | only ranges observed across several pages; no brand, text, image, color value or layout of one page; the measured pages are listed in the spec references, not shipped |
| Learn step | a taste-learning skill and a domain-first interface skill (MIT) | corrections become class rules with their reason (C5) |

## Transversal decisions

- **C1 Purpose gate** — a style technique is allowed when `DESIGN.md` records why; only access, truth and function block absolutely.
- **C2 Anti-convergence** — concrete reference, divergent directions on named axes, seeded roll recorded in Direction, local history, self-similarity test.
- **C3 Clusters** — one trait is weak; several traits of one cluster on one screen are a finding. Trait lists are dated data.
- **C4 Contract** — `DESIGN.md` in the open format plus the kit's Direction and Known Gaps; the template carries no values.
- **C5 Learn** — user corrections become rules with their reason.
- **C6 Verifiable scale** — every boldness level has observable criteria; density is its own axis.
- **C7 Accessibility** — WCAG 2.2 AA is normative; APCA only complements.
- **C8 pt-BR text** — tells listed per language; the em dash is normal Portuguese.
- **C9 Pinned data** — every adapted file has a commit, a hash and a review date.

## Contradictions resolved

| # | Topic | Resolution |
|---|---|---|
| X1 | Heading weight | Verifiable hierarchy (size step ≥ 1.25× or weight contrast ≥ 200); the weight is the contract's choice |
| X2 | Icon libraries | The library is a recorded choice; the rule is one style, one stroke, one size per level |
| X3 | Arrow on buttons | One arrow style, only on actions that go elsewhere |
| X4 | Bento | Only when contents really differ in size |
| X5 | Section borders | Levels 1–3 do not cross; 4–5 may, when recorded |
| X6 | Horizontal scroll on mobile | Allowed for same-type sets with visible affordance and keyboard; never for main content |
| X7 | Measure | Body 45–75 characters (read mode 60–75); titles and interface labels exempt |
| X8 | Em dash | Normal in pt-BR; counts only at high density inside a cluster |
| X9 | Very common sans faces | Counted data and a cluster trait; a reason in the contract releases it |
| X10 | Near-black text | The contract's value; counted only inside the template-chrome cluster |
| X11 | System fonts | System in body and interface of operate mode and on native; persuasive display faces chosen with a reason |
| X12 | Translucent bars | Contract choice; translucency needs reduced-transparency and measured contrast |
| X13 | Form validation | Never before typing, never after the cause; on blur and submit; revalidate while typing after an error |
| X14 | Stagger and scroll reveal | Stagger on mount allowed outside frequent UI; reveal on scroll only at levels 4–5 or in the page's one moment |
| X15 | Default easing | `DESIGN.md` fixes one curve per role |
| X16 | Card hover | At most 2 px lift on linked, infrequent cards; frequent lists color only; never scale and shadow together by default |
| X17 | Contrast method | WCAG 2.2 AA normative (C7) |
| X18 | White space | Density is a contract axis; the defect is space without structure (sparse sections) |
| X19 | Warm off-white ground | Allowed when the contract ties it to the physical scene |
| X20 | Token names | Role in the token, world in the prose |

## Updating a source

The maintainer runs `scripts/check-provenance.mjs --online` in the kit repository: it compares each pinned source with its current head and lists the files to review. After review, the record gets the new commit, hash and dates. Clusters past `reviewBy` are reported by the offline check.
