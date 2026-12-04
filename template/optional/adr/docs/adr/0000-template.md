# ADR-0000: Short decision title

- **Status**: Proposed
- **Date**: YYYY-MM-DD
- **Decision owners**: Team or role
- **Related**: Issue, specification, pull request, incident, or previous ADR

## Context

Describe the problem, constraints, forces, and evidence that require a durable decision. Include scale, security, privacy, operability, compatibility, and migration concerns that materially affect the choice. Do not use this section to justify a decision after the fact.

## Decision drivers

- Driver with a measurable or observable consequence.
- Constraint that viable options must satisfy.
- Risk that the decision must reduce.

## Considered options

### Option A: Name

Describe the option, not only its implementation.

**Benefits**

- Benefit tied to a decision driver.

**Costs and risks**

- Cost, failure mode, or long-term constraint.

### Option B: Name

Describe the option with the same level of detail as the preferred option.

**Benefits**

- Benefit tied to a decision driver.

**Costs and risks**

- Cost, failure mode, or long-term constraint.

## Decision

State the selected option and the boundaries where it applies. Record assumptions that would invalidate the decision.

## Consequences

### Positive

- Expected improvement and how it will be observed.

### Negative

- Accepted trade-off and who owns it.

### Risks and mitigations

- **Risk**: Failure mode.
  - **Mitigation**: Preventive, detective, and recovery controls.

## Security and privacy

Record changes to trust boundaries, authorization, secrets, personal data, retention, audit, dependencies, and threat model. Write `No material change` only after checking each area.

## Delivery and migration

1. Reversible first step.
2. Compatibility or dual-read/write period, when needed.
3. Validation and observability gate.
4. Cutover.
5. Cleanup and deprecation deadline.

## Validation

- Automated checks that enforce the decision.
- Runtime signals that show whether it works.
- Rollback or roll-forward trigger.

## Review triggers

Revisit this ADR when a named assumption changes, a metric crosses a threshold, a security incident exposes a gap, or the deprecation date is reached.
