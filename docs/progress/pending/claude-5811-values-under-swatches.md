## (2026-12-29) — Brand and Contrast show each swatch's primitive and hex (#5811)

**What changed.** Owner decision A: under each swatch on Brand and Contrast, the palette step and hex, the hex and the token
name each a copy button, as on Surfaces & fills and Interactive. The value shown only on hover is gone.

**What a diff cannot show.** Brand's preview and Contrast's sections were the only readers of the hover value, so the
`identity` switch in `sections/kit.ts` went with it rather than staying as a flag every caller passes the same way. The
Style guide's ground caption gets the same line: it was a pill with a hover value and no swatch of its own beside it in a card.
Both pages get taller, and every token name on them is now a button, so each is a Tab stop.

**Review fix.** The ground caption's two buttons and the inverse strip's hex kept their text under "Copied": an ink
rule more specific than the one that hides it (#6911 for the strip). `test:smoke` now reads every copy button's
computed color in the Copied state, and holds each section to one identity line per color swatch, so a swatch that
loses its line fails by name.
