## (2026-12-24) — The docs site's token pages have their data (#5983)

**What changed.** `apps/studio/docs-data/tokens.mjs` gives a row for every token of the three hosted brands: its words, its value and the color it resolves to in light, dark and the two high-contrast modes, and the contrast ratio the engine recorded. Nothing is drawn yet: the pages wait on the owner's look and Q-DS10.

**What a diff cannot show.** `test-docs-tokens.ts` compares the rows with the emitted files, and also works out 864 ratios per brand from the two colors printed beside them. A comparison with the file alone would pass a ratio copied from the wrong mode of the same file.

**For the page's author.** Prism3's file carries an example second brand. Its modes and palettes are left out of the rows, but the engine's own sentences on five color roles still name its modes ("in dark and brand-b-dark modes"). The rows keep the engine's words, so the fix belongs in the engine's sentence.
