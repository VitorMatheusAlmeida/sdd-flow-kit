# precise-console

**Boldness 2 · operate, read · compact · software, service**

A dense operations screen where boldness means precision: aligned tabular numbers, status readable without color, one action per row, no decoration.

## When to use

- People keep the screen open for hours and act on rows (alerts, orders, tickets, shipments).
- Comparison across rows matters more than any single number.

## When not to use

- Occasional visitors who need guidance → `documentation-hub` or `ledger-institutional`.
- Executive summary screens read once a week → consider a report layout instead.

## Composition

- Top bar (system name, shift, user) and a filter rail with counts per district.
- One table with sticky header, mono digits, status as icon + word + color, one row action.
- Detail drawer on selection; the table keeps its scroll position.

## Motion

State changes only (100 ms). New data never animates in; counts update in place and in the tab title.

## Accessibility

- Text 15.16:1 on the shell; every status color ≥ 5.3:1 on white.
- Status never by color alone; row actions are real buttons with the alert in their name.
- Table uses `<th scope>`; focus ring 2 px with offset, visible on every row control.

Preview: `preview.html` (offline; fonts in `fonts/`).
