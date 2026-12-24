## (2026-12-24) — Every token has a place on the docs site (#5983)

**What changed.** The rail has a Foundations group: Color, Type, Space and size, Shape and Motion. Each page shows the Prism3 example brand, with a switch to Aurora and Harbor under the title (Q-DS10). A color role has its name, its purpose and one cell for each mode: a sample, the value, the ramp step and the measured contrast.

**Kept current.** The pages read the engine's committed output. `PAGES` in `docs-tokens.mjs` places every token once, and one it doesn't place stops the site build. `test-docs-token-pages.ts` reads the drawn pages against each brand's token file.

**What a diff cannot show.**
- The drawing had two modes. A brand has four, and the spec asks for a cell for each, so high contrast is there too.
- Text and borders are drawn on the color their contrast was measured with. A fill can't be, so its cell names it.
- A role's "avoid when" isn't drawn, as in the approved row. That also keeps the sentences in #6374 off the site; the issue is still open for the engine.
- A brand's own face shows only where the device has it. The site's own two fonts are a later PR (Q-DS11).
