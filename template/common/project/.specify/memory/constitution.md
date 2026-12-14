# [PROJECT_NAME] Constitution

<!-- Example: Spec Constitution, TaskFlow Constitution, etc. -->

## Core Principles

### [PRINCIPLE_1_NAME]

<!-- Example: I. Library-First -->

[PRINCIPLE_1_DESCRIPTION]

<!-- Example: Every feature starts as a standalone library; Libraries must be self-contained, independently testable, documented; Clear purpose required - no organizational-only libraries -->

### [PRINCIPLE_2_NAME]

<!-- Example: II. CLI Interface -->

[PRINCIPLE_2_DESCRIPTION]

<!-- Example: Every library exposes functionality via CLI; Text in/out protocol: stdin/args → stdout, errors → stderr; Support JSON + human-readable formats -->

### [PRINCIPLE_3_NAME]

<!-- Example: III. Test-First (NON-NEGOTIABLE) -->

[PRINCIPLE_3_DESCRIPTION]

<!-- Example: TDD mandatory: Tests written → User approved → Tests fail → Then implement; Red-Green-Refactor cycle strictly enforced -->

### [PRINCIPLE_4_NAME]

<!-- Example: IV. Integration Testing -->

[PRINCIPLE_4_DESCRIPTION]

<!-- Example: Focus areas requiring integration tests: New library contract tests, Contract changes, Inter-service communication, Shared schemas -->

### [PRINCIPLE_5_NAME]

<!-- Example: V. Observability, VI. Versioning & Breaking Changes, VII. Simplicity -->

[PRINCIPLE_5_DESCRIPTION]

<!-- Example: Text I/O ensures debuggability; Structured logging required; Or: MAJOR.MINOR.BUILD format; Or: Start simple, YAGNI principles -->

## [SECTION_2_NAME]

<!-- Example: Additional Constraints, Security Requirements, Performance Standards, etc. -->

[SECTION_2_CONTENT]

<!-- Example: Technology stack requirements, compliance standards, deployment policies, etc. -->

## [SECTION_3_NAME]

<!-- Example: Development Workflow, Review Process, Quality Gates, etc. -->

[SECTION_3_CONTENT]

<!-- Example: Code review requirements, testing gates, deployment approval process, etc. -->

## Visual Identity

<!-- Kit section. Keep it when a frontend or mobile architecture skill is installed; delete it otherwise.
Filled by the design skill configured in sdd.config.json (walkthrough.designSkill). Principles and reasons live
here; exact values live in DESIGN.md; tone, positioning and evidence live in PRODUCT.md. Never copy values here. -->

**Audience**: [VISUAL_AUDIENCE]

<!-- Example: Harbor crews checking berths before sunrise, on a phone, in wet gloves -->

**Primary task**: [VISUAL_PRIMARY_TASK]

<!-- Example: Find the next free berth and its tide window -->

**Visual principles**:

[VISUAL_PRINCIPLES]

<!-- Example: 1. Times lead every screen, because crews scan for one number — 2. One committed color marks only the next tide, because a second accent would compete with it -->

**Contract**: [DESIGN.md](../../DESIGN.md) holds the normative tokens and the Direction; [PRODUCT.md](../../PRODUCT.md) holds positioning, tone, concrete reference, brand commitments, available evidence and the physical scene. A change to a token of a published DESIGN.md is an amendment of this constitution: bump the version and write the reason.

**When it applies**: a feature whose spec has a `Design Scope` section is planned, broken into tasks and built with the design skill configured in `sdd.config.json` (`walkthrough.designSkill`); a feature without it never loads that skill. A Design Scope of kind `identity-change` is an amendment of this section.

**Visual identity version**: [VISUAL_IDENTITY_VERSION]

## Governance

<!-- Example: Constitution supersedes all other practices; Amendments require documentation, approval, migration plan -->

[GOVERNANCE_RULES]

<!-- Example: All PRs/reviews must verify compliance; Complexity must be justified; Use [GUIDANCE_FILE] for runtime development guidance -->

**Version**: [CONSTITUTION_VERSION] | **Ratified**: [RATIFICATION_DATE] | **Last Amended**: [LAST_AMENDED_DATE]

<!-- Example: Version: 2.1.1 | Ratified: 2025-06-13 | Last Amended: 2025-07-16 -->
