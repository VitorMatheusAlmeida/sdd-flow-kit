# Review checklist

Design review of a screen or flow against the brief and `DESIGN.md`. Two independent passes: **critique first, detector second**, so the detector never anchors the judgment.

## 0. Evidence before verdict

- [ ] A current capture exists for every route and width under review (1440, 768, 390). Missing or stale capture → recapture before judging.
- [ ] `DESIGN.md`, `PRODUCT.md` and the Visual Identity section of the constitution are open. Without a defined authority, say so instead of inventing a target.

## 1. Critique (before reading any alert)

- [ ] **Specificity** — would an unrelated product use this screen without changing anything? If yes, the direction did not land.
- [ ] **Swap test** — swap the type pair for a default sans and the primary for blue: if nothing is lost, the identity lives nowhere.
- [ ] **Squint test** — blur the capture: the one thing to see first is still first; the hierarchy survives.
- [ ] **Signature test** — name the one element that belongs to this product (the concrete reference in Direction). If none, list what to add.
- [ ] **Token test** — every visible value maps to a token; one-off values are listed.
- [ ] **Type, material, ground** — say in one line each: what type does, what the surfaces are made of, what the ground (background) is. A missing answer is a finding.
- [ ] **Boldness** — compare the four observable signals (h1 ÷ body, brand area, hero media, motion) with Direction; record drift either way.
- [ ] **Cognitive load** — one primary action per view; grouping matches the task; no choice without information; no hidden state; errors before the cause are absent.
- [ ] **Text** — read aloud; check text tells as clusters, not word by word; nothing from the do-not-invent list.
- [ ] **Motion** — watch in slow motion (or frame by frame) and on a real phone when the feel cannot be judged from code; reduced motion keeps every piece of content.

## 2. Detector (after the critique)

- [ ] Run the walkthrough screen scan and read the design findings section.
- [ ] Every blocking finding (`access`, `truth`, `function`, and `design-color` with a palette) is fixed before the flow closes.
- [ ] Every style finding is fixed **or** waived with a purpose line in `DESIGN.md`.
- [ ] Compare detector and critique: an alert the critique missed is a lesson for `reference/learn.md`.

## 3. Recording a waiver

A waiver is a list item in Do's and Don'ts (or Surface Variants, or Direction) that names the code in backticks and gives a reason of at least 20 characters tied to the brief:

```markdown
- Do keep `cluster:newspaper-grid` because the berth list copies the printed tide notice of the harbor office.
```

The scan then reports the finding as `waived` with that reason. A waiver never applies to access, truth or function rules.

## 4. Severity

| Level | Meaning | Spec 002 finding |
|---|---|---|
| P0 | blocks use or excludes people (access, truth, function) | blocking; fixed before the PR |
| P1 | breaks the contract visibly (wrong palette, wrong type, boldness drift on a key screen) | fixed in the flow, or waived with reason |
| P2 | inconsistency that accumulates (scale near-duplicates, mixed icons) | fixed or listed in Known Gaps |
| P3 | polish | optional, listed |

A static page is scanned too: `scan-screens.mjs` of `flow-walkthrough` with a scenario that has `"accounts": []` and `--site file:///<folder>`.

## 5. Closing

- [ ] Findings written in this format: `location | rule ID | evidence | impact | minimum fix | validation`.
- [ ] Corrections the team made by hand during review are offered to the learn step, so the next session does not repeat them.

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
