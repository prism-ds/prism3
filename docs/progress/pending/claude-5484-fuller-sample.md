## (2026-12-31) — Color's preview opens on a sample page (#5484)

Surfaces & fills and Interactive open their previews on one sample page, drawn in the brand's own colors: text and links,
buttons in every state, fields, status colors, icons, borders, page backgrounds, a card, an inverse section, a dialog on
its scrim, glass and gradients. The full lists stay under it (Q-CT2 A, Q-CT10 B).

- **Four things are drawn in use for the first time:** glass, a field with an error, a disabled field, and a button and a
  field on a card. "Controls sit on" now changes something in its own page's preview.
- **The test's list is the owner's coverage table, typed by hand.** `5484-sample` finds each part by its word and holds its
  drawn colors to the committed emission. It never reads the roles the sample writes on its parts (`data-sg-binds`), which
  are there for the press that opens a setting.
- **It is a picture:** spans, no controls, no Tab stop.
- **Its layout is in `chrome.css`,** not in `styles.css`, whose live-rule ledger needs a sweep of every browser suite for a
  new rule.
- **`gradientCss` moved** to `preview/sample.ts`. The sample reads `gradientsByMode`, so an added brand's gradients are its
  own; the Gradients section under it still draws the main brand's (#7070).
