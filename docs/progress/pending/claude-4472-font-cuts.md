## (2026-12-16) — Faces with no italic, a mode's own cut in the preload, a stale preview comment (#5370, #5385, #5418)

Three small fixes under #4472, one PR.

- **#5370.** `NO_ITALIC` gains Manrope and Space Grotesk. Evidence: Google Fonts' family metadata lists upright weights only for both (Inter, the control, lists a `…i` variant at every weight), and its CSS API answers an italic request for either with 400 "Font family not found". `knownCutsOf` now reports their weights upright only, so the Type page and the preload stop treating `Manrope Italic` and `Space Grotesk Italic` as real cuts.
- **#5385.** `modeFamilyFaces` crossed a custom mode's family with the cut each bound text style bakes, which is the default mode's. A mode that moves a weight holds another cut in the bound cut variable, so its own cut was never preloaded. It now reads the cut variable's literal in that mode, and falls back to the baked cut only where the variable is missing or aliases. The file shim checks only the baked cut, so the new arm reads the plan.
- **#5418.** A `preview.ts` comment described the reverted short mode labels. Comment only.
- **#5346 is not in this PR.** Its table fix landed in #5375. What remains is the owner's decision A (Brand B moves to a heading font with a real italic, three candidates with screenshots), a design call left for its own lane.
- **Trap for a re-verifier.** `regen --check` is clean before and after: nothing emitted moves, so the engine note is a patch.
