# product-editorial

**Boldness 3 · persuade · regular · software, physical-product, service**

A product page that commits to one brand color as a field, puts an asymmetric claim beside the real product, and earns trust with the product itself rather than stock imagery.

## When to use

- One product, one action (try, download, book a demo).
- The product UI or object is the strongest evidence available.

## When not to use

- Many offers competing for attention → `marketplace-showcase`.
- An institution answering factual questions → `ledger-institutional`.

## Composition

- Hero: 7 columns of claim on the committed color field, 5 columns of product overlapping the field edge.
- Product illustration built in the DOM with `inert` and one-sentence description, not a screenshot image.
- "How it works" in three numbered steps in a row; closing band repeating the field and the action.

## Motion

One entrance (420 ms rise + fade of the product shot); button state changes at 150 ms. Reduced motion: the product is simply there.

## Accessibility

- White on the field 10.21:1; text on background 14.79:1; accent 5.53:1.
- The DOM illustration is `inert` and has `role="img"` with an accessible name, so it is not read or focused as real UI.
- The only primary action keeps the same name at the top and at the end.

Preview: `preview.html` (offline; fonts in `fonts/`).
