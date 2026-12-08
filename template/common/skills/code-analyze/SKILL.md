---
name: code-analyze
description: Use when the request is to analyse, review or assess code — a PR or branch review, a review report, a review comment, "review this code", "analyse this module", "is there a bug here?". Hunts real bugs, flow problems and inconsistencies, always applies clean-code, and applies only the backend-modules, frontend-modules, or mobile-modules skills installed in the repository.
---

# Code analysis — bugs, flow, inconsistency and the bar

An analysis says **what is wrong, where, why, how much it weighs and what to do** — and separates what blocks from what is preference. The focus, in this order: **bug**, **flow problem**, **inconsistency**, **break of the bar**. Only what is **valid** goes in: confirmed by reading the code, running it or seeing the test — or marked "worth testing" when it could not be confirmed. Speculative noise stays out.

The bar is the installed skills, never the surrounding code: `clean-code` always applies; architecture skills apply only when their package exists in the current agent skill directory. A missing architecture skill is not fetched, inferred, or treated as installed. A divergence of the neighbour is a finding, not a model.

**The whole bar goes in, not only what breaks.** Code that works but contradicts a practice the skills ask for is a finding. Examples: a list of ids in the query string (`GET /companies?ids=1,2,3`); a transaction that crosses modules; a route without authorization by resource; a token readable by JavaScript. A bug jumps out on reading; a break of the bar only shows to whoever goes through the checklist. That is why the measurement goes **item by item** through the checklist (section 4) of each piece of the skills the diff touches, and not only through the summary in [`reference/checklist.md`](reference/checklist.md), which is the index.

**Language:** the report and the comments are written in the project language (`project.locale` in `sdd.config.json`); code, identifiers and file names stay as they are.

## Pick the output

| Request | Output |
|---|---|
| "review the branch", "analyse the PR", "review report" | **Report** (section 6), ordered by priority |
| "comment on the PR", "write the review" | **Comment** (section 7), one per chosen point |
| "analyse this module/file" (no diff) | **Measurement**: a list of findings and of divergences from the bar, in the report format |

## 1. Process

1. **Size and shape of the change:** `git log --oneline <base>..<branch>` and `git diff --stat <base>...<branch>`. Separate written code from generated code (Prisma client, `dbml/`, lockfile, generated migration) and from binaries.
2. **Read whole files, not only the diff.** State, lifecycle, side effects, error paths and the boundary between layers only show in the complete file — and in the caller.
3. **Read the intention:** spec, contract, the flow's scripts and flowchart, issue, commit messages and PR description. Each is a promise; the code must keep it.
4. **Hunt bugs** (section 2), **flow problems** (section 3) and **inconsistencies** (section 4), in that order.
5. **Run the deletion and necessity pass before praising additions.** For every package, layer, wrapper, script, check, generated artifact, catalogue, ratchet and parallel model touched or added, identify its current consumer, owner, run path and the simpler platform/framework option. Inventory nearby unused dependencies and dead files. A manual-only validator or a script with no recurrent caller is a finding; so is retaining two solutions for one concern without evidence.
6. **Measure against the installed bar** for what changed. First inventory which sibling skill packages exist. Apply `clean-code` to any code, then open only applicable installed architecture skills:
   - backend, when installed → `backend-modules`, with `cross-module-writes.md`, `personal-data.md` and `security.md`;
   - frontend, when installed → `frontend-modules`, with `boundaries.md`, `contract.md`, `urls-and-routes.md` and `security.md`;
   - mobile, when installed → `mobile-modules`, with `boundaries.md`, `contract.md`, `security.md`, `offline-and-storage.md` and `review-checklist.md`;
   - screens → the screen points of `flow-walkthrough`, and the configured design skill for visual intent.

   Skip a domain section when its architecture skill is absent. Do not report the absence itself as a finding: module-skill installation follows repository scope.
7. **Confirm before stating.** Follow the data: where it comes from, where it passes, where it is written. Library behaviour is checked in its documentation or its code (`node_modules`). Run the test when you can. Without confirmation, write "worth testing", never "it is broken".
8. **New or pre-existing?** A problem that already existed is cited, but only blocks if the PR makes it worse or depends on it.
9. **Classify** (section 5) and say explicitly what blocks the merge.

## 2. Bugs — where to look

- **Error paths and edges:** empty list, `null`/`undefined`, zero, empty text, a non-existent id, a page past the last one, a date at the edge of the day or the time zone.
- **Async:** a forgotten `await`, an unhandled `Promise`, `forEach` with `async`, a `Promise.all` that should stop at the first error (or the opposite).
- **State concurrency:** read-modify-write outside a transaction or an atomic operation; a prior check treated as a guarantee; two tabs, a double click.
- **Transactions:** a write that must be atomic and is not; an external call (e-mail, HTTP, queue) inside the transaction; work queued before the commit.
- **Data:** a filter that disappears when the parameter is missing; a pagination `total` with a different filter from the page; non-deterministic ordering; a shallow copy that changes the original.
- **Permission:** a route without a guard; another person's or company's data reachable; a check only on the screen.
- **Lying types:** an `as` hiding a real `null`; an optional field treated as required; an API response typed differently from what the route returns.
- **Client:** an effect with a missing dependency; state that does not reset when the item changes; a failed load that becomes an empty list; a form that submits twice.

## 3. Flow problems

The flow is the journey of whoever uses the system, end to end (spec, `fluxos.drawio`, scripts).

- **Dead end:** a state the person cannot leave — an expired link with no resend, a pending sign-up with no way to finish, an error with no retry.
- **A step missing or out of order:** the code lets a step the flow requires be skipped, or requires one the flow does not have.
- **Invalid transition:** a state that moves to another the rule does not allow (cancelling what is already cancelled, approving what was already decided).
- **A decision outcome without handling:** the flow has "yes" and "no"; the code handles only one.
- **A forgotten external effect:** an e-mail, a notice to another role or a queue the flow promises and the code does not fire — or fires in a case the flow does not foresee.
- **A message different from the promised one:** the error sentence in the code is not the one in the script.

## 4. Valid inconsistencies

Only an inconsistency that changes behaviour or misleads the reader goes in:

- **Code × spec/script/contract:** the implemented rule is not the promised one.
- **Backend × client:** a field, status or message the route returns differently from what the screen expects.
- **Rule × message/comment:** a comment or message promising a stronger rule than the implemented one. On a divergence, do not assume which side is right: point it out and ask which is the rule.
- **Commit/PR × diff:** "e2e test" in the commit with no test in the diff; "fixes X" with no change in X.
- **Rule × rule:** the same rule written two ways in two places.

A style difference with no effect is not an inconsistency: it is a nit, at most.

## 5. Priority

| Priority | When | Blocks the merge? |
|---|---|---|
| **High** | a bug in the main flow, data loss, a security failure (someone else's data visible, a route without a guard, an exposed secret), a dead end in the main flow | Yes |
| **Medium** | wrong behaviour in a real case, a flow problem off the main path, an inconsistency that changes behaviour, a break of the structural bar (a service touching the database, another owner's table, a transaction crossing modules, folders by layer; in web and mobile: `feature` importing `feature`, `data-access` crossing scopes, an API type written by hand, a `platform` driver knowing the domain), a security practice of the bar not followed with no confirmed exploit, a rule only on the screen, a missing migration | Usually yes |
| **Low (bar)** | a practice of the bar with no security or structure effect: a list of ids in the URL, transient state in the URL, a cache key outside the factory, a historical suffix in a name | No, but it goes in the report |
| **Low** | robustness, performance with no measured pain, a rare edge case, type and test hygiene, a dependency with no written reason | No |
| **Nit** | style, name, text, order | No |

Each point states its **certainty**: "confirmed" (I read the code, ran it, saw the test) or "worth testing".

## 6. Report template

```md
# Analysis: `<branch>` × `<base>`

<N commits, ~X lines (how much is generated or binary)>.

**Summary:** <overall state in one or two sentences; what must change before the merge>.

## What is good

- **<Aspect>:** <why it is good>.

---

## 1. <Point title> (priority <high | medium | low>)

<What happens, where (`file:line`), in which scenario, and why it is a problem. Which rule, flow or promise breaks.
Confirmed or "worth testing"; new or pre-existing.>

- **Change:** <what to do, with short code if it helps>.
  - Pros: <…>
  - Cons: <…>
- **Leave as is:** <when it is acceptable, if it is>.

## 2. …

## Pre-existing divergences (do not block)

- `<file>`: <what differs from the bar>.

## Minor details

- **<File or subject>:** <a nit in one sentence>.

**Suggested order:** <what to solve before the merge, what goes along, what becomes a follow-up, what is optional>.
```

- Order by priority, not by file order.
- A bug or a flow problem brings the **scenario that reproduces it** (input, state, step).
- One point per problem; if two share the same solution, say so in both.
- With more than one solution, give pros and cons and say which one you recommend.

## 7. Comment template

```md
I understood the intention of <what the author meant to solve>, and it makes sense because <real benefit>.
I found <N> points:

1. **<Short point>** (<priority>). <What happens and in which scenario.> <Suggestion.>
2. **<Short point>** (<priority>). <…>

<code example, if it helps>

<None of this blocks the merge / Point 1 blocks>.
```

A direct, respectful tone: state the concrete problem, the certainty and the suggestion, in the project language.

## 8. Boundaries of this skill

- **It does not edit code** during the analysis. A fix only when asked, and then by the bar of the skills.
- **It does not measure against existing code.** The neighbour off the standard goes into "pre-existing divergences".
- **It does not invent certainty.** What was not confirmed stays "worth testing"; what neither changes behaviour nor misleads the reader does not become a finding.
