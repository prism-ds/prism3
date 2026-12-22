## (2026-12-22) — A derived minimum width says what the engine builds, and a check holds it (#641)

**What changed.** The `min-width` line in the Button family's and ToggleButton's `anatomy.derived` named `minWidthMultiplier`, which nothing defines. It now names the brand setting `buttonMinWidthMultiplier`, the rounding up to a multiple of 8px, and the baseline density the heights are read at. `docs/28` no longer calls the multiplier unbuilt.

**What holds it.** `test.ts` reads the setting and the grid out of the sentence, sets that setting on a brand, and counts up to the floor itself. The built floor must match at five multipliers and every size. It also checks that every setting or token a `derived` sentence names is real. The validator refuses an unknown or blank `derived` key: `isButtonFamily` selects on `min-width`, so a misspelled key would have dropped a definition out of the button settings in silence.

**What a reader could trip on.** The plan carries `derived`, so rewording it moves every button member's plan stamp, and `schema/component-surface.json` with it. No drawn size, token or prop moves, and `EXECUTOR_REVISION` stays put. The name check lives in the test, not the validator, so the settings list is not pulled into the schema module every surface bundles.

**Left alone.** The minimum is still a frozen number per size. A token for it is #5641, deferred. The wording is DRAFT, for the owner.
