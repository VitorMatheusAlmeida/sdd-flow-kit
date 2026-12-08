---
name: clean-code
description: Apply technology-neutral code quality, maintainability, dependency, testing, review, and safe version-control practices when writing, changing, reviewing, or refactoring code.
---

# Clean code

Use this skill for code-level quality in any language. It does not prescribe architecture, storage, frameworks, deployment platforms, or domain security controls.

## Scope and activation

Use it for names, focused units, explicit failures, dependency choices, comments, tests, refactoring, reviews, and version control. Do not use it to choose system boundaries, persistence, transport, or platform policy.

## Precedence

Apply law and safety obligations first, then explicit requirements, repository decisions and ADRs, this baseline, and local conventions. A repository decision may override a preference, but never a known legal or security requirement. Improve legacy code incrementally; prioritize exploitable, data-loss, and correctness risks and do not widen the requested change without evidence.

## Baseline

- Make intent visible through precise names and small, cohesive units.
- Validate untrusted input at its trust boundary and keep failure paths explicit.
- Add dependencies only for a demonstrated need after checking maintained built-ins and existing dependencies.
- Run a deletion-first pass on the touched area: remove unused dependencies, files, scripts, wrappers, generated artifacts and duplicate solutions; retained machinery needs a current consumer, owner and routine run path.
- A check that only works when someone remembers a special command is not protection. Put it in the existing CI/test routine or do not add it.
- Wrap a third party only when the wrapper creates a stable policy boundary, narrows an unstable API, supports substitution, or centralizes security. Do not create pass-through wrappers.
- Test observable behavior at the cheapest reliable level. Keep tests deterministic and independent.
- Refactor in small behavior-preserving steps behind tests.
- Keep identifiers in English. Product text follows the product locale; comments follow the repository policy.

## Review workflow

1. Read requirements, ADRs, repository policy, and nearby tests.
2. Inspect the changed behavior and trust boundaries.
3. Report only evidence-backed findings.
4. Format each finding as: `location | rule ID | evidence | impact | minimum fix | validation`.
5. Distinguish blocking defects from maintainability advice.

## Reference map

- Normative rule index and verification: [`reference/review-checklist.md`](reference/review-checklist.md)
- Version control and collaboration: [`reference/version-control.md`](reference/version-control.md)
- Naming, functions, comments, formatting, failures, objects, classes, tests, dependencies, design, smells, and safe refactoring: files in [`reference/`](reference/)

Load only the reference needed for the current question.
