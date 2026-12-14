# Typography

## By mode

- `persuade` and `experience`: the display face carries a voice; it is chosen and its reason is written in `DESIGN.md`.
- `operate` and `read`: stability first; one family often suffices; a fixed scale in `rem`.
- System faces are valid for body and interface text in `operate` and in native apps. A display face in `persuade` or `experience` needs a chosen face with a reason.
- A face being the most generated default is not forbidden; it is a signal counted in `library/clusters.json`. "It matches the subject" is not a reason on its own.

## Scale and hierarchy

- Scale by ratio: about 1.2 dense, 1.25 product, 1.333 expressive.
- Hierarchy must be verifiable: adjacent roles differ by a size step of at least 1.25× (1.2× below 1024 px) **or** a weight contrast of at least 200. The weight itself is a `DESIGN.md` choice.
- Build hierarchy with size, weight and leading together; weight and color do more than size. Plan four text levels: primary, secondary, tertiary, muted.
- Tracking depends on size: negative on display (floor −0.04 em), never negative on body. Leading is inverse to size.

## Reading

- Measure: 45–75 characters per line for body and reading subtitles (`read`: 60–75). Measure it in `ch` on the paragraph, not on the container: a wide container with a narrow paragraph is fine; a narrow container with a wide paragraph is not. Tables may exceed 120 characters.
- Body text at least 16 px; nothing below 12–13 px. Light text on dark compensates with leading, tracking and weight.
- `text-wrap: balance` on headings, `pretty` on body; no manual `<br>`.
- Sentence case. No tracked uppercase labels by reflex, no single highlighted word in a heading. Visual structure is information: "01 / 02 / 03" only for a real sequence.
- Live text, never text in images. A number never separates from its unit; `tabular-nums` in tables; real ellipsis and curly quotes.

## Fonts are self-hosted and licensed

- Only families with a license that allows self-hosting and redistribution (OFL-1.1, Apache-2.0, UFL-1.0, MIT, CC0-1.0). `library/font-licenses.json` lists verified families.
- Files live inside the project and load by local path; never a CDN or a remote stylesheet.
- Ship only the weights used; subset when the language allows; set a metric-compatible fallback (`size-adjust`, `ascent-override`).
- The Typography section of `DESIGN.md` lists each family as `- <Family> — license: <SPDX id> — files: <local path> — weights: <list>`; the validator enforces it.

## Inputs on touch screens

Form inputs use at least 16 px text at touch widths; smaller text makes mobile browsers zoom the page on focus.

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
