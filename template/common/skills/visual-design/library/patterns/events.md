# Events

Three page types live in this family and they are composed differently: **discovery** (find something to go to), **listing** (narrow a long result set) and **event or festival page** (convince and sell one thing). Decide which one before choosing sections.

## Purpose

- Discovery: browse by place, date and category; the action is opening an event.
- Listing: filter and compare many results; the action is narrowing.
- Event / festival: desire and urgency; the action is buying a ticket.

## Frame

- Header in one row, logo left; search plus a **location selector** in the header on discovery and listing; primary action at the right ("create", "buy"). Sticky on discovery and listing, overlaying the hero on event pages.
- Page scroll, no app panes. Listing adds a filter rail of 220–260 px on the left.

## Sequence — discovery (2.5–6 viewports)

| | Section | Height | Notes |
|---|---|---|---|
| R | Hero | 0.5–0.9 | Full-bleed photo of people at an event, h1 left over a dark scrim, one or two actions; optional proof numbers at the bottom right |
| R | Category tiles | 0.3–0.4 | 6–8 tiles in one row: portrait image or icon + short label; scrolls sideways on mobile |
| R | Near you | 0.6–1.2 | Heading with the city as an inline switcher; date tabs (today, this weekend, free); event card grid 4 per row |
| O | Destinations | 0.4–0.6 | City tiles with the name over the image, in a carousel with arrows — when the product spans several cities |
| O | Promotion band | 0.3–0.5 | Coupon or discount in a saturated band with one action — when there is an offer |
| O | Popular places | 0.2–0.3 | Chips or link lists by city/region (also serves search engines) |
| R | Footer | 0.3–0.6 | Dense columns; app download; legal |

## Sequence — listing

Breadcrumb and title (0.15) → toolbar (result count, sort, view toggle, map toggle) → **two columns 3/9**: filter rail with checkbox groups (category, date, price, format) and "show more" per group; results as horizontal rows (image left at ~1.6:1, text right) or a 3-per-row grid → numbered pagination or "load more". On mobile the rail becomes a "Filters (n)" button opening a sheet.

## Sequence — event or festival page (4–8 viewports, boldness 4–5)

| | Section | Notes |
|---|---|---|
| R | Hero | Split 6/6 or full-bleed: date and place set as display type, line-up poster or key art, a single "buy" action; at level 5 the headline is the poster |
| R | Ticket info tiles | 3 tiles side by side in distinct saturated colors: sectors, payment conditions, packages — each with one link |
| O | Line-up | Artist portraits in a grid or the line-up as a typographic poster by day |
| O | Side programme | Band with its own sub-identity (pattern background, badge) and a portrait row |
| O | Video | One embedded aftermovie, 16:9, with a custom poster frame |
| O | Map / venue | Stages and access — when there are several stages or cities |
| R | Sponsors | Logo wall grouped by tier, small logos, generous spacing |
| O | Newsletter | One field and one action on a colored band |
| R | Footer | Social, policies, organiser |

## First screen

h1 40–72 px (discovery uses 28–50 px; festivals go to the display size of the direction). Media covers 40–100% of the screen; 1–2 primary actions; search present on discovery and listing.

## Anatomy

- **Event card** (vertical): image 16:9 or 2:1 on top with radius of the direction → small status label over the image ("almost sold out", "promoted") → date and time in an accent color or uppercase small label → title max 2 lines → venue / city in muted text → price or "free" → icon actions (save, share) bottom right. Width 240–320 px; the whole card is one link.
- **Event row** (listing): thumbnail left, then date, title, place, price stacked; save icon at the far right.
- **Category tile**: image or icon + label under it; the selected tile has the accent ring.
- **City tile**: photo with name over a bottom gradient, 3:4 or 1:1.
- **Promotion**: coupon code in a monospace chip with a copy action, the deadline visible.

## Motion map

- Level 1–2: hover lifts cards (shadow or 2–4 px translate, 150–200 ms); skeleton shimmer while results load; carousel slides 300–400 ms.
- Level 3: staggered fade-up of cards on first load (40–60 ms between items); the date tabs slide an underline.
- Level 4–5: marquee of artist names or dates; key-art parallax in the hero; torn or wavy dividers between colored bands; a countdown to the date. Pause control for anything that loops; everything still under reduced motion.

## Responsive

Category tiles and destinations become horizontal scrollers with the next item peeking; card grid goes 4 → 2 → 1 (or a 1.2-item scroller per row); the city switcher stays in the first screen; the buy action becomes a sticky bottom bar on event pages.

## Variations

- **Calendar-first** (axis: navigation): a week strip replaces category tiles; cards grouped under day headings.
- **Map-first** (axis: layout): split 5/7 with the list left and a sticky map right.
- **Poster** (axis: boldness): the page is a sequence of full-bleed colored bands, display type 120 px+, line-up as typography.

## Traps

- Cards with no date or no place — the two facts people scan for.
- A hero carousel of five banners nobody reaches; one strong slide plus a promotion band works better.
- Filters that reset on back navigation; filter state belongs in the URL.
- Cookie banner covering the buy action on mobile.
