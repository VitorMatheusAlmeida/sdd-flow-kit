# UX journey design — deciding screens and navigation without guessing

> A piece of `speckit-flows`. It turns a user journey into a proposed screen and navigation map.
> It does not approve product navigation by opinion: material choices are validated with people or
> decided by the owner.

## Ownership of the decision

- **`speckit-flows` owns the journey decomposition**: tasks, proposed screens, transitions,
  back/cancel/resume behaviour and where the journey enters global navigation.
- **`frontend-modules` / `mobile-modules` own code placement and route shells**, after the product
  flow is decided.
- **The owner approves product intent.** When a feature creates or changes global navigation,
  names, number of destinations or role-specific entry points, the flow records the proposal and
  the validation needed; it does not silently make the decision final.
- **`flow-walkthrough` validates the implemented route to each screen**. A tree test validates
  whether people can find a destination before implementation when navigation changes.

## Start with tasks, not pages

Before naming a screen, list the actor's tasks in order:

1. trigger: what starts the journey;
2. goal: the observable result the actor wants;
3. required decisions and information;
4. interruptions and return point;
5. safe exits: back, cancel, retry, sign-in, offline;
6. next task after success.

A page count is an output of those tasks, not an input. There is no fixed maximum. A fixed number of
steps without a tested reason is as arbitrary as putting the whole journey on one screen.

## Keep steps on one screen when

- they serve one user goal and share the same context;
- later fields depend on an earlier choice and can use progressive disclosure;
- feedback, confirmation or loading is local to the action, not a destination;
- splitting would make the person re-read the same summary or confirm the same information twice;
- back/cancel would have no meaningful intermediate state to preserve.

Use inline states, drawers or dialogs only when they do not need a shareable URL/deep link, do not
contain a journey of their own and return to the same context. A dialog is not a shortcut for an
underspecified screen.

## Split into another screen when

At least one of these is true and the split lowers cognitive or operational load:

- the actor starts a distinct task or has a different success criterion;
- the state must be addressable, shareable, deep-linkable or restorable after app termination;
- permission, ownership or role changes at that boundary;
- the step has its own loading/error/empty/offline lifecycle or external hand-off;
- interruption must resume at this step without replaying the previous one;
- the screen has competing primary actions or asks for unrelated decisions at once;
- the operation is continuous and needs a dedicated mode (scanner, camera, map, media editor);
- a destructive or legally meaningful confirmation needs its own explicit review of consequences.

Do not split merely because the data model has another entity, the API has another route, or the
implementation has another component.

## Global navigation

A global destination earns a tab/item when it is a frequent, independent task that people must
switch to from many places. It does not earn one because a route exists.

- Focused journeys — sign-in, checkout, onboarding, scanner, editor — are stacks/flows, not tabs.
- A destination that is not shipped yet does not appear as an empty tab.
- A role-specific operation appears only for an authorised role and is visually separated when its
  operating mode is different (for example participant versus staff check-in).
- Back from detail preserves list position, filters and selection. Sign-in returns only to an
  allowlisted destination. Cancel preserves or discards state according to an explicit rule.
- Unknown links, expired sessions and incompatible versions lead to a safe known destination.
- Use the product language and task words, not internal entities or technical terms.

When the feature creates or changes global navigation, record a **tree-test requirement** before
calling the number or names final:

- profiles: every materially different actor/role;
- measures: correct destination, first click, abandonment and the wrong branch chosen;
- task prompt states the goal without teaching the label;
- result and owner decision are linked in the child spec or UX evidence.

## Cognitive walkthrough gate

For every proposed screen and step, answer:

1. Does the person have the right goal at this point?
2. Can they find the correct action?
3. Will they understand that the action moves toward the goal?
4. Will they perceive and understand the result?

A "no" changes the screen split, label, navigation or feedback before implementation. Do not solve
findability by adding explanatory text when a clearer structure or task name fixes it.

## Mobile and operational journeys

- Ask device permissions in the action that needs them; denial leaves the rest of the app usable.
- Camera journeys have a manual alternative.
- Offline/download states expose only what changes the person's decision: ready, updating,
  outdated, failed, retry; cursors, namespaces and transaction ids stay in contracts/evidence.
- Continuous staff work is a cycle (`scan → brief result → ready`) rather than a sequence of
  confirmation pages. Sync and conflict handling stay out of the fast path.
- Test interruption: background, process death, network loss, expired session and account switch.
  Record where the journey resumes and how duplicate mutation is prevented.

## What the flow must record

For each journey, add to the script (and reflect in draw.io captions/notes):

| Decision | Required record |
|---|---|
| Screen inventory | screen name, actor task, primary action, why it is separate |
| Navigation | entry point, global destination or focused stack, back/cancel/success destination |
| State | loading, empty, error/retry, no permission, offline, interrupted/resumed |
| Role | who sees the entry point and who must not |
| Validation | cognitive walkthrough; tree test when global navigation changes |
| Open choice | proposed options, evidence needed, owner decision; never hidden as implementation detail |

## Anti-patterns

- One screen per API route or database entity.
- One screen per acceptance criterion without checking whether they are the same task.
- A dashboard/tab for a feature that has no current content.
- Wizard steps created only to make the screen look shorter.
- A single long form with unrelated decisions, several primary actions and no safe resume point.
- Modal inside modal, or a modal with navigation/deep-link needs.
- Technical state in the user's copy (cursor, idempotency key, namespace, transaction).
- Fixing uncertain navigation by generating more pages instead of testing the information
  architecture.

## Sources behind the rule

The method combines cognitive walkthrough and tree testing (Nielsen Norman Group), mobile checkout
research that favours fewer repeated decisions and less manual entry, WCAG 2.2 plus Apple/Android
accessibility guidance, and Android offline-first guidance. Project research may add stricter
constraints; cite it in the feature artifacts rather than copying it into this skill.
