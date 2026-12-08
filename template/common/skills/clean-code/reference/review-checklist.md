# Clean-code review checklist

Verification levels: **S** static inspection, **U** unit test, **I** integration test, **R** review/history inspection.

| ID | Observable condition | Level |
|---|---|---|
| CC-001 | Names communicate purpose without hidden type or domain assumptions. | S |
| CC-002 | Each unit has one cohesive reason to change and keeps one abstraction level. | S, U |
| CC-003 | Untrusted input is validated at the boundary; invalid states fail explicitly. | S, U, I |
| CC-004 | Errors preserve useful context without exposing secrets or sensitive values. | S, U |
| CC-005 | Tests assert observable behavior and remain deterministic and isolated. | U, I |
| CC-006 | A new dependency has a documented need, maintenance check, and bounded API use. | S, R |
| CC-007 | A wrapper adds policy, substitution, normalization, or security rather than forwarding calls. | S, U |
| CC-008 | Refactoring is behavior-preserving, scoped, and protected by tests. | U, R |
| CC-009 | Logs, fixtures, comments, and history contain no credentials or personal data. | S, R |
| CC-010 | Exceptions to this baseline cite a requirement or repository decision and a review condition. | S, R |
| CC-011 | The touched area was inventoried for unused dependencies, files, scripts, wrappers and duplicate solutions; each was removed or has a tracked owner and reason. | S, R |
| CC-012 | Every new check runs in the existing CI/test routine; every retained script has a recurrent caller, owner and frequency. | S, R |
| CC-013 | Every new layer, generated artifact or parallel model has a current consumer and owns policy that a simpler option cannot express. | S, U, R |

A blocking finding must include location, rule ID, evidence, impact, minimum fix, and validation.
