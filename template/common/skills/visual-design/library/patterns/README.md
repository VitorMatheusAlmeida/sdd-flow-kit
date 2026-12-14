# Composition patterns

Kit-authored recipes for the five page families a product most often needs: **events**, **institutional**, **ERP / back office**, **finance** and **task boards**. Each file describes how pages of that family are composed — frame, section sequence, component anatomy, motion map, responsive behaviour — distilled from measuring many real pages at 1440 px and 390 px. No brand, text, image, color value or layout of a single page is copied; the numbers are ranges observed across several pages, rounded.

They are **starting structures, not templates**. A recipe tells you which sections a page of this family usually needs and how they tend to be built, so nothing is left to the model's default. The direction (`DESIGN.md`) still decides the look: palette, type, shape, boldness. Two products using the same recipe must still look different.

## How to use

1. Pick the family in [page-anatomy.md](../../reference/page-anatomy.md#1-purpose-and-register) by purpose, not by sector: a festival's ticket checkout is a *finance-like task*, a museum's collection search is a *listing*.
2. Read the **frame** and the **section sequence**; keep the required sections, choose among the optional ones with the brief.
3. Take the **component anatomy** for the repeated items (card, row, column) and adapt it to the content you actually have.
4. Take the **motion map** at the boldness of the direction — each recipe lists what moves at level 1–2 and what is added at 4–5.
5. Write the result in `DESIGN.md` (Layout, Components, Motion) as the page decision described in [page-anatomy.md](../../reference/page-anatomy.md#10-recording-a-page-decision).
6. After building, scan the screen and compare the measured composition with the recipe you chose.

## Recipe format

Every file uses the same blocks, so recipes can be compared:

```
Purpose        what the page is for and the one action that matters
Frame          page | sidebar+content | three-pane; header behaviour; where it scrolls
Sequence       ordered sections: kind · height (viewports) · background · columns · edge
               R = required, O = optional, C = appears on a condition (selection, empty result)
First screen   h1 size band, media share, number of primary actions, search or not
Anatomy        card / row / column / tile: parts in reading order, ratios, states
Motion map     role → property → trigger → duration; per boldness band
Responsive     what collapses, what becomes a carousel, what becomes a bottom bar
Variations     two or three compositions that differ on a named axis
Traps          what generated pages of this family get wrong
```

Units: heights in viewports (1.0 = one screen), widths in the 12-column split (`8/4`), sizes in px at 1440 unless noted.

## Files

- [events.md](events.md) — discovery, event page, line-up, cities, promotions.
- [institutional.md](institutional.md) — mission, news, programs, transparency, services.
- [erp.md](erp.md) — list report, record page, data table, filters, bulk actions.
- [finance.md](finance.md) — balance overview, transactions, charts, money movement; also the persuasion site of a financial product.
- [kanban.md](kanban.md) — board, columns, cards, list/table toggle, card detail.
