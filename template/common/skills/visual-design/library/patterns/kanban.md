# Task boards (kanban)

Work moving through stages. The **board** is the main view; most products also offer **list/table**, **timeline** and **calendar** views of the same items, and a **card detail** panel.

## Frame

- Top bar: workspace or project name (editable), view tabs (board, table, timeline, calendar), filter, group by, search, members, primary "new item".
- Board scrolls horizontally; each column scrolls vertically on its own; the page does not scroll. A collapsible project sidebar of 220–260 px is optional.

## Board

| | Element | Notes |
|---|---|---|
| R | Column | Width 260–320 px, gap 8–16 px; header with stage name, item count, optional limit ("4 / 5"), add and menu; background a tint one step off the page |
| R | Card | See anatomy; gap 6–8 px between cards |
| R | Add item | At the bottom of each column (and at the top on long columns) |
| O | Swimlanes | Horizontal groups by person, priority or epic, each collapsible with its own count |
| O | Done column | Collapsed or limited to recent items |
| C | Empty column | Short message and drop target outline |

## Card anatomy

Labels as small colored chips (with text, never color only) → title max 3 lines → meta row: identifier, priority icon, due date (accent when late), checklist progress "2/5", comments count → assignee avatars bottom right (stacked, max 3). Cover image optional at the top. Radius 4–12 px; a subtle shadow or 1 px border; hover raises slightly and shows a quick-edit icon.

## Table view

Same items as rows: checkbox → id → title with label chips → status chip → priority → assignee → due date → menu. Row height 44–52; toolbar with filter chips, view options and "new"; pagination or virtual scroll. Measured: 26 rows on one 1440 × 900 screen with a sticky header.

## Card detail

Right drawer 480–640 px or a centered modal: title editable in place → status and assignee selectors in a row → description (rich text) → checklist → attachments → activity and comments thread at the bottom, newest last. The board stays visible behind a drawer.

## Motion map

- Drag: on pick-up the card lifts (shadow larger, 1–3° rotation, cursor grabbing); a placeholder of the same height opens where it will land; other cards shift 150–200 ms; drop settles 150 ms. Keyboard alternative: move to column / position from the card menu.
- Drawer slides 200–250 ms; new card fades and expands in place; skeleton shimmer while columns load.
- Product site of a board tool (level 3–4): hero with a large board mockup, blur-in entrance (transform + filter once), feature tabs swapping screenshots, scroll reveal fade and slide-up.

## Responsive

Mobile shows one column at a time with the stage names as swipeable tabs and counts; drag becomes "move to" from the card menu; the table view becomes a list of rows with title, status and due date; card detail becomes a full-screen sheet.

## Variations

- **Calm board** (axis: density): wide columns, large cards with covers, few meta icons — personal or editorial planning.
- **Engineering board** (axis: density): narrow columns, identifiers and priority icons, swimlanes, dark theme common.
- **Pipeline** (axis: purpose): columns are sales or hiring stages, cards show a value or a person, column header sums the values.

## Traps

- Columns that cannot be read without horizontal scroll at 1280 px — cap visible columns or allow collapse.
- Drag as the only way to move a card.
- Labels distinguished only by color; late dates only by red.
- Card meta icons without text alternatives.
