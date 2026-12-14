# Finance

Two very different pages share this family: the **money app** (balances, movements, payments — a working tool) and the **financial product site** (persuade someone to open an account or adopt a system). Do not mix their composition.

## Money app

### Frame

sidebar + content (sidebar 240–290 px: accounts, payments, cards, reports, settings) or a top bar with tabs; dark and light both common. Global actions — send, request, transfer — always one step away (top right or a floating group).

### Overview sequence

| | Block | Notes |
|---|---|---|
| R | Greeting row | Short greeting or page title, period selector, primary action |
| R | Balance | Total in display size with tabular figures, change in the period, an area or line chart under it (8/12) |
| O | Quick actions | 3–5 pill buttons with icons: send, pay, deposit, move — beside the balance (4/12) |
| R | Accounts / cards | List or small cards: name, last digits, balance right-aligned |
| R | Recent movements | Table: date, description with counterpart avatar or icon, category chip, amount right (credit and debit distinguished by sign and color, never color alone), status |
| O | Insights | 2–3 tiles: spending by category (bar or donut), upcoming bills, cash-flow forecast |

### Measures

KPI grids of 3 per row with value, delta badge and a sparkline; amounts in tabular figures; negative values with a minus sign; currency symbol smaller than the value; radius 6–12; chart lines 1.5–2 px with the area at 10–20% opacity.

### Motion

Number values update with a short fade, not a count-up in working screens; chart draws once on first load (line stroke 400–700 ms); skeletons while balances load; success of a payment is a clear state change (check icon, receipt), not confetti.

## Financial product site

### Sequence (9–17 viewports — the longest pages measured)

| | Section | Notes |
|---|---|---|
| R | Hero | Very large h1 (80–112 px), centered or left; a phone or card mockup or a person with the product; 1–2 pill actions; at level 4+ a tool in the hero (simulator, rate converter, fee calculator) |
| O | Proof strip | Customer count, rating, regulator note or partner logos |
| R | Product blocks | Alternating media / text splits (6/6 or 7/5), each with one product, a short claim and one action; one block on a saturated brand band |
| O | Comparison | Table of plans or fees with the recommended column highlighted |
| O | Calculator | Inputs left, result right updating live; the disclaimer under the result |
| R | Security | Protection, regulation, support — often with an illustration; plain language |
| O | Testimonials | Carousel of quotes with photo, name and business |
| R | FAQ | Accordion, one or two columns |
| R | Footer | Dense legal text: company data, regulator, ombudsman, rates disclosure |

Buttons are pills in most pages measured; radii are large (16–24 px and full rounding on chips); one saturated brand color carries the bands; photography of people using the product dominates.

### Motion (product site)

Level 3: staggered fade-up on sections entering (the most frequent animation measured: opacity and transform once); numbers count up once; cards tilt slightly on hover. Level 4–5: scroll-linked mockup that changes screens while the text column scrolls past (sticky media); line-drawing illustrations; a looping brand gradient in the hero with a pause control.

## Responsive

App: sidebar becomes a bottom bar of 4–5 items; quick actions become a row of round icon buttons under the balance; tables become movement rows (description and date left, amount right). Site: split blocks stack media first; the hero tool moves under the headline, not after the fold.

## Variations

- **Calm ledger** (axis: register): light, serif figures, hairline rules, no illustrations — wealth and accounting.
- **Consumer bright** (axis: boldness): one saturated brand color, pill shapes, people photography.
- **Operator dark** (axis: surface): dark app frame, dense KPI grid, small type — treasury and trading desks.

## Traps

- Amounts not aligned, proportional figures in columns, inconsistent decimals.
- Positive and negative distinguished only by green and red.
- Fees and conditions hidden behind tooltips; legal text in low contrast.
- Decorative charts with no axis or period.
