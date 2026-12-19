---
engine: minor
---
A brand can now choose how strongly an outline control's edge shows at rest, with the new `interactiveBorder` input
(`bold` or `subtle`; `interactiveBorder` is the decided key, #3346 P1 A). `bold`, the default, keeps today's edge: it matches its label, label overrides
included, so a brand that doesn't set it gets the same tokens as before. `subtle` moves the page's resting outline edge,
`interactive.<c>.border.rest`, to the lightest step of the label's own color that still clears 3:1 on the page, the
card, the dialog and `background.secondary` (the destructive edge on its own darker ground). That is the field border's
contract, so a subtle outline edge reads like a field edge. Hover and pressed still match the label, and selection
marks (`interactive.<c>.indicator.*`) never move. Light and dark only: high contrast and the inverse band stay bold. An
explicit override of the resting edge still wins. No token name changes. The reference brand's seed now sets `subtle`
(#3346).
