## (2026-12-24) — The token check pairs a solid accent with the text made for it (#6356)

**What changed.** `suggest.ts` answers `accent.solid.foreground`, and the same with `strong` and `bold`, with `text.on-brand` instead of `interactive.primary.on-fill`. The background name already answered `foreground.brand`, which carries that ink in the metadata.

**Why the test missed it.** `#5995 READABLE PAIR` measures every pair of names, but only on three example brands, where the button's label happens to read on the brand fill. A light teal is now a fourth brand. Six ordinary brands were tried; this was the only pair below its floor that the test doesn't already excuse.

**Trap.** #6106 moves Aurora's dark button one step, which shows the same fault there. It needs this fix first.
