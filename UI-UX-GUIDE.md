# UI and UX workflow

This guide explains how to use sdd-flow-kit to design web and mobile journeys that people can find, understand, complete, and recover when something goes wrong.

The kit does not choose a visual style or product behavior for you. It supplies a repeatable process, technical boundaries, accessibility requirements, and evidence gates. Product decisions remain in the feature spec.

## What good UI and UX mean here

A journey is ready only when:

- a representative person can find its entry point;
- each screen has one clear purpose and a visible next action;
- back, cancel, retry, interruption, and return behave deliberately;
- loading, empty, error, offline, unauthorized, and unsupported-version states have a safe exit;
- the critical task works with keyboard or device assistive technology;
- measurements exist per task instead of only as a product-wide average;
- a second walkthrough finds no new defect.

A list of screens, routes, or components is not a journey. A journey starts with a user trigger and ends with an observable result.

## End-to-end workflow

### 1. Specify the user outcome

Run `/speckit-specify`. For each user story, record:

- actor and goal;
- trigger and final observable result;
- acceptance scenarios;
- access and privacy boundary;
- empty, error, offline, interruption, and recovery cases;
- measurable outcome.

Do not prescribe layout, framework components, database fields, or implementation details in the spec.

### 2. Plan contracts and platform constraints

Run `/speckit-plan`. Decide:

- which API owns each rule and authorization decision;
- which state belongs in the URL, server cache, device storage, or interaction state;
- supported devices, viewports, and assistive technologies;
- whether offline behavior exists and exactly what it stores;
- which permissions and device capabilities the journey needs;
- compatibility, rollout, and rollback expectations.

Use `frontend-modules` for React + Next.js and `mobile-modules` for React Native + Expo. They define engineering boundaries, not the product's navigation labels or business behavior.

### 3. Draw the full journey

Run `/speckit-flows` after the plan. `fluxos.drawio` is the detailed journey source and `roteiros/R##-*.md` is its executable summary.

The drawing must include:

- every screen and the information it presents;
- every field, option, and visible button;
- user and system actions;
- decisions with every exit labelled;
- exact or proposed safe error messages;
- external effects such as e-mail, payment provider, or another role;
- return, retry, cancellation, and hand-off to another journey;
- accessibility and offline alternatives where applicable.

Keep technical mechanics out of screen copy unless they change the person's decision. A cursor, idempotency key, cache key, transaction, or opaque identifier belongs in the contract and evidence, not the primary interface.

### 4. Inspect learnability before implementation

Use a cognitive walkthrough with product, design, engineering, support, and operations when relevant. At every step ask:

1. Does a first-time user have the right goal here?
2. Can they find the correct action?
3. Will they understand what that action does?
4. After acting, can they tell whether progress or success happened?

Record the problem at the step where it occurs. Do not solve a navigation problem with explanatory text if the action itself can be made obvious.

Reference: [Nielsen Norman Group, cognitive walkthroughs](https://www.nngroup.com/articles/cognitive-walkthroughs/).

### 5. Test navigation labels and hierarchy

When a feature creates or changes primary navigation, run tree testing before fixing tabs, menus, or categories.

Give participants a goal without naming the destination, for example: "You need the ticket for tonight's event. Where would you go?" Record:

- first destination;
- final destination;
- success without help;
- backtracking;
- abandonment and the label that caused it.

Do not create an empty destination for a future feature. Do not mix a staff operation with participant navigation unless users and access rules prove that arrangement.

Reference: [Nielsen Norman Group, tree testing](https://www.nngroup.com/articles/tree-testing/).

### 6. Prototype only what needs learning

Use Figma, draw.io, or a lightweight interactive prototype. Prototype the decision and transition, not every pixel.

Prototype when you need to learn:

- whether people find an entry point;
- whether a label or grouping is understood;
- whether a form has unnecessary decisions;
- whether status and recovery are clear;
- whether staff can repeat a task under pressure.

The draw.io flow remains the source of the agreed journey. A prototype is test material, not a second requirements source.

### 7. Test realistic tasks

Observe representative people completing a task without step-by-step instruction. Use a short form or spreadsheet with:

| Field | What to record |
| ----- | -------------- |
| task | outcome requested, without button names |
| profile | visitor, customer, operator, staff, administrator |
| device and viewport | actual device/browser and relevant settings |
| completion | completed without help, with help, or not completed |
| first destination | correct or incorrect |
| time | total, and p95 when the sample supports it |
| errors | count and step |
| recovery | recovered without help or not |
| interruption | background, refresh, lost network, expired session, or restart |
| accessibility | keyboard/screen reader/font scaling result |
| finding | observable evidence, impact, smallest correction, regression test |

Do not record a participant's real name, e-mail, payment, ticket, QR code, credential, or other unnecessary personal data.

Usability requires observing representative users performing realistic tasks: [Nielsen Norman Group, Usability 101](https://www.nngroup.com/articles/usability-101-introduction-to-usability/).

### 8. Turn findings into tasks

Run `/speckit-tasks`, then `/speckit-flows` to ensure one walkthrough task per script.

A useful task names:

- the journey or rule it proves;
- exact file or artifact;
- happy path, stress, access, and absence cases;
- expected user-visible result;
- test or evidence required.

Do not create a task such as "improve UX". Split it into observable work, such as preserving filters on return, announcing an async result, or rearming a scanner after a valid read.

### 9. Decide the visual identity before building screens

The journey decides what the screen must do; the visual identity decides how it looks and sounds, once for the whole product. Use the `visual-design` skill (installed with `frontend` and `mobile`), in this order:

1. **Constitution** — `/speckit-constitution` records the audience, the primary task and the visual principles in its Visual Identity section.
2. **Direction** — the skill rolls three directions from the archetype catalog, each diverging on a named axis, and commits one with its seed and the defaults it rejects.
3. **`DESIGN.md`** — the tokens, components and Direction of the committed choice, validated by `validate-design-md.mjs`; `PRODUCT.md` keeps positioning, tone and the evidence the product may show.
4. **Build** — screens use only the tokens; a new value is a decision in `DESIGN.md`, not in a component.
5. **Walkthrough design scan** — `scan-screens` compares every screen with `DESIGN.md` and with the recurring generated-interface clusters (step 11).

The rules live in the skill; this guide only places the step in the flow.

### 10. Implement with the architecture skill

For web:

- start with Server Components and keep route files as shells;
- put a journey in `feature-*`, presentation in `ui`, API/cache ownership in `data-access`, and pure logic in `util`;
- put shareable filters in the URL and keep sensitive/transient state out;
- preserve keyboard, focus, labels, zoom, and status announcements.

For mobile:

- keep route files as shells and journeys in `feature-*`;
- put device APIs behind domain-free `shared/platform` drivers;
- request permissions in the context of the action;
- use development/release builds for native evidence;
- design offline behavior explicitly; never persist private server state by accident.

### 11. Walk through, fix, and repeat

Use the `flow-walkthrough` skill for every R##. It checks function, access, visual behavior, absence cases, API, security, accounts, and device states. Its screen scan also measures contrast, focus, moving media and drift from `DESIGN.md`; only WCAG AA criteria and the explicit kit floor block, style findings are fixed or waived with a reason in `DESIGN.md`.

The first pass is not approval. Fix every finding or record an explicit product decision, add a regression test when mechanical, and run a second pass until no new finding appears.

## Web checklist

Before a web journey is ready:

- [ ] Primary action and page title are evident without reading instructions.
- [ ] URL represents shareable identity, search, filter, sort, page, and tab state where applicable.
- [ ] Back, refresh, direct link, and opening in a new tab preserve the intended result.
- [ ] Keyboard order, visible focus, labels, errors, dialogs, and async announcements work.
- [ ] Layout survives supported viewports and 200% zoom.
- [ ] Loading is not rendered as empty; error has a safe retry; destructive actions are deliberate.
- [ ] A cognitive walkthrough and realistic task test cover each critical journey.

See `template/common/skills/frontend-modules/reference/components.md` and `review-checklist.md`.

## Mobile checklist

Before a mobile journey is ready:

- [ ] The task works on representative iOS and Android devices.
- [ ] VoiceOver, TalkBack, and large font complete the same critical task.
- [ ] Touch targets meet 44 pt on iOS and 48 dp on Android.
- [ ] Back gesture/button, app background, restart, network loss, and session expiry are deliberate.
- [ ] Permission denial has an alternative and does not create a prompt loop.
- [ ] Offline content shows readiness, progress, cancellation, retry, last sync, and removal.
- [ ] Camera journeys have a non-camera alternative and do not announce or log raw scanned content.
- [ ] Performance claims come from release builds on representative devices.
- [ ] A cognitive walkthrough and realistic task test cover each critical journey.

See `template/common/skills/mobile-modules/reference/components-accessibility-and-performance.md`, `device-capabilities.md`, `offline-and-storage.md`, and `review-checklist.md`.

## Staff and high-pressure operations

A staff workflow needs more than a normal happy path. Simulate:

- continuous queue and repeated operation;
- one-handed use;
- low light and camera denial;
- intermittent or absent network;
- low battery and storage;
- expired or nearly expired offline data;
- two devices acting on the same resource;
- a conflict that must not block the next person;
- role revocation, account switch, and wrong event.

Keep the current event/context visible. Give brief multimodal feedback without relying only on color, sound, or vibration. Background synchronization must not stop a valid local operation unless the spec explicitly requires it.

Targets such as scan time, rearm time, or queue throughput are product decisions. Measure a baseline and approve the target in the feature spec instead of copying a vendor claim.

## Accessibility baseline

Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) together with platform guidance:

- [Apple Human Interface Guidelines](https://developer.apple.com/design/)
- [Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps)
- [React Native accessibility](https://reactnative.dev/docs/accessibility)

Automated tools help find defects but do not approve a journey. Combine them with keyboard or device navigation and human task completion:

- axe or equivalent for web semantics;
- Lighthouse as a supporting signal, not the UX verdict;
- Android Accessibility Scanner;
- Xcode Accessibility Inspector;
- VoiceOver and TalkBack on real devices.

## Offline and permissions

For offline design, define the critical subset that must work, the data stored, its owner, age, expiry, removal, retry, and conflict behavior. Reference: [Android offline-first guidance](https://developer.android.com/topic/architecture/data-layer/offline-first).

Ask for camera, notifications, biometrics, or location only when the person chooses the action that needs it. Explain the benefit first and handle denial, restriction, unavailability, and return from system settings. Reference: [Android notification runtime permission](https://developer.android.com/develop/ui/compose/notifications/notification-permission).

## Common failures

Avoid:

- designing screens before agreeing on the end-to-end journey;
- copying a neighboring screen as the architecture or UX standard;
- adding tabs for features that do not exist yet;
- showing technical state instead of a decision or recovery action;
- asking all permissions on first launch;
- using color, toast, vibration, or sound as the only feedback;
- hiding a bad checkout or staff flow inside an average success rate;
- treating a generated screenshot, automated scan, or passing E2E test as user validation;
- making users prevent duplicate payment by following instructions instead of blocking it in the system;
- forcing staff to wait for synchronization after every scan;
- recording personal data in UX evidence.

## Definition of done

A UI/UX change is done when:

1. spec and flow agree;
2. navigation and critical steps were inspected before implementation;
3. representative tasks were tested and measured;
4. accessibility and interruption cases pass;
5. implementation follows the appropriate architecture skill;
6. every walkthrough finding is fixed or explicitly decided;
7. the second walkthrough has no new finding;
8. evidence contains no unnecessary personal or sensitive data.

Source material in this guide is summarized and paraphrased. Follow the links for the original guidance.
