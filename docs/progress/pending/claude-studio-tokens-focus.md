## (2026-12-23) — The Tokens page prints the exported values, and preview controls keep keyboard focus (#6063, #6064, #5932)

**What changed.** Every value on the Tokens page is found one way, by `state/token-value.ts`, which reads each step of a token's chain in the mode shown. The controls on Contrast, the Motion and Brand previews, Tokens, and **Unpair icons from text** keep focus when they are used.

**Values (#6063, #5932).** There was a reader per kind of token, and each followed a different part of the chain, then fell back to Light or to a dash. `test-token-value.ts` compares every value in every mode with the files Export writes, for the three example brands and for the issue's edit to Harbor. A section now has a column per mode whenever a value in it moves, however far down the chain, where it looked one step down before. A preset is two steps from its curve, so its single column said Light's for every mode. A color prints as the file writes it, so a brand on `rgb` colors reads `rgb(…)` where it read a hex. Springs are not in the exported files, so they are held to the brand's own numbers.

**Focus (#6064).** `redrawKept` in `ui/lever-kit.ts` wraps a view's own redraw in `keepFocus`. Unpair and Pair are one button under two hooks, so pressing either lands on the other. Tested with real key presses in Chromium, not with a screen reader.
