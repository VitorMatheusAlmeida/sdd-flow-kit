# Interface writing and states

Product text uses the product locale. Examples of generated-text tells for Brazilian Portuguese live in `library/text-tells.pt-BR.json`; this file states the rules.

## Messages

- Hierarchy of the message per state: what happened, why, what to do next.
- An action is a verb plus an object ("Publish report"). The action keeps its name through the flow ("Publish" → "Published").
- Destructive actions name the object and the consequence; prefer undo over confirmation.
- Errors say what, why and the way out; never an internal code, a vendor or a mechanism name; never an apology without a way out.
- Names come from what the person understands ("notifications", not "webhook settings").

## Empty and failure states are different screens

| State | Content |
|---|---|
| First use | what this place is for, why it is empty, the first action, what will appear, help |
| Filtered to nothing | the filter that caused it and how to clear it |
| No permission | who can grant it; never a blank page |
| Error | what failed and how to retry |
| Loading | the real layout in skeleton only when the operation takes 300 ms or more |

## Forms (shape)

Visible label above the field; field height about 48 px; input text at least 16 px; the error under its field, linked with `aria-describedby`; one status line for the form; success only after the real submission.

Validation timing: an error never appears before the person types and never after the cause; validate on leaving the field and on submit; once an error is shown, revalidate while typing.

## Marketing copy

- Write a **fact sheet** before writing: what the product does, for whom, proof that exists. An empty field stays empty.
- One **voice card**: one register for the product, the least like the last project; voice stays, tone changes (pricing, FAQ, forms and plain errors are calmer).
- Hero: the h1 names the category, one hard fact, a noun in every heading, the button is verb plus object, few actions with one wording.
- **Missing essential content** (hours, prices, programme): ask. With nobody to ask, use demonstration data, say so once in a visible notice and list it in the report.
- **Action with no backend:** the control does what it says (send by e-mail, call, copy) and its label names that; never a button that only pretends.
- **Nothing invented:** no testimonial, number, customer, award or photo the project does not have; assumptions are marked and reported; no "(example)", brackets or lorem ipsum in shipped text; demonstration data is labelled.

## Generated-text tells

Tells are counted per screen and act only in clusters, like visual tells. In Brazilian Portuguese the em dash is normal punctuation (dialogue, apposition); only a high density inside a cluster counts. Overcorrection is also a tell: removing every dash, every adjective or every rhythm leaves text that reads as filtered.

---

Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: `provenance.json`; license text: `THIRD_PARTY_NOTICES.md` of the kit.
