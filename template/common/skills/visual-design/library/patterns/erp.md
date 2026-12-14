# ERP and back office

Systems used all day by the same people: registers, orders, stock, people, approvals. Density, predictability and speed win over expression; color is reserved for status.

## Purpose

Find a record, act on it, and come back. The main page types are the **list report** (table of records), the **record page** (one object with sections), the **work dashboard** (what needs attention today) and the **form** (create or edit).

## Frame

- **sidebar + content** (sidebar 240–320 px, or a 48–56 px icon rail that expands) or **three-pane** (navigation · list · detail). The page itself does not scroll; panes scroll independently.
- Top bar 48–56 px: app or module switcher, global search (with a keyboard shortcut), notifications, user menu. No marketing elements.
- Page title row: title 20–28 px, record count, primary action right ("New"), secondary actions in a menu.

## List report

| | Block | Notes |
|---|---|---|
| R | Title row | Title, count, primary action |
| O | Saved views | Tabs or a select: "All", "Mine", "Late" — each a saved filter |
| R | Toolbar | Search inside the list, filter chips (each removable), "add filter", column visibility, density, export |
| R | Table | Sticky header; checkbox column; first column is the record name and the link; status as colored chip; numbers right-aligned with tabular figures; dates in one format; row action menu at the far right |
| C | Bulk bar | Replaces the toolbar when rows are selected: "n selected", actions, clear |
| R | Footer | Rows per page, "page x of y", previous / next |
| C | Empty / no result | Different messages: nothing yet (with the create action) vs nothing matches (with "clear filters") |

## Record page

Header (name, status chip, key facts in a row of 3–5 label/value pairs, actions) → tabs or anchored sections (details, items, history, attachments) → in each section a two-column label/value grid or an item table → an activity timeline in a right column (4/12) or a tab. Editing in place per section, with save and cancel at the section, not at the page bottom.

## Work dashboard

Row of 3–4 **KPI tiles** → one main chart (8/12) beside a short list of items needing action (4/12) → a recent-records table. Every tile links to the filtered list it summarises.

## Measures observed

- Row heights: 40 (compact), 48–53 (default), 64–69 (relaxed / two-line rows). Offer density as a setting.
- Type scale is small and tight: 12 / 13 / 14 / 16 with 20–28 for the page title; weights 400 and 600.
- Radius 2–8 px; borders and 1 px dividers instead of shadows; saturated area under 3% of the screen.

## Anatomy

- **Table row**: checkbox → name (link, medium weight) with a secondary line optional → status chip → owner avatar → amounts (right) → date → menu. Hover tints the row; focus outlines it; selected keeps a tint plus the checkbox.
- **Status chip**: dot or tinted background + text; the set of statuses and colors is fixed in `DESIGN.md` and never by hue alone.
- **KPI tile**: label → value 24–32 px → delta with arrow and period → optional sparkline; tile is a link.
- **Filter chip**: "field: value ×"; the add-filter control opens a field list, then a value picker.
- **Field**: label above, help text below, error replaces the help text; required marked consistently.

## Motion map

- Level 1–2 (this family's range): row hover 100–150 ms; panel or drawer slides 200–250 ms; skeleton rows while loading; spinner only for actions over 1 s; toast enters from a corner and stays until read for errors.
- Nothing loops on screen except progress; no entrance animation on data.

## Responsive

The table keeps the name, status and one key number; other columns move into an expandable row or the record page. Sidebar becomes a menu; the bulk bar becomes a bottom sheet; three-pane becomes push navigation (list → detail).

## Variations

- **Spreadsheet** (axis: density): inline-editable cells, frozen first column, row height 32–36.
- **Card list** (axis: layout): each record as a card with 3–4 facts — for records with images or few fields.
- **Split view** (axis: navigation): list left, record right, no page change — for queues processed in order.

## Traps

- Marketing hero, illustrations or large headings inside the app.
- Actions only on hover (invisible on touch and to keyboard users).
- Filters lost after opening a record and coming back.
- Status shown by color alone; numbers left-aligned; mixed date formats.
- Confirmation dialogs for reversible actions — offer undo instead.
