## (2026-12-25) — Every token has a place on the docs site (#5983)

**What changed.** The rail has a Foundations group: Color, Type, Space and size, Shape and Motion. Each page shows the Prism3 example brand, with a switch to Aurora and Harbor under the title (Q-DS10). A color role has its name, its purpose and one cell for each mode: a sample, the value, the ramp step and the measured contrast.

**Kept current.** The pages read the engine's committed output. `PAGES` in `docs-tokens.mjs` places every token once, and one it doesn't place stops the site build. `test-docs-token-pages.ts` reads the drawn pages against each brand's token file.

**What a diff cannot show.**
- The drawing had two modes. A brand has four, and the spec asks for a cell for each, so high contrast is there too.
- Text and borders are drawn on the color their contrast was measured with. A fill can't be, so its cell names it.
- A role's "avoid when" isn't drawn, as in the approved row. That also keeps the sentences in #6374 off the site; the issue is still open for the engine.
- A brand's own face shows only where the device has it. The site's own two fonts are a later PR (Q-DS11).
- A token name is one long word. It ran under the swatch beside it at 760, 1024 and 1280, with every test green; it now breaks after a dot, as on a component's specs page. Under 1280 a swatch stands above its value.
- Forced colors removes backgrounds and shadows, so samples of lengths, corners and colors went blank. Every sample now opts out of it. Borders were tried first: `test-docs-look.ts` holds every border to the site's 1px line, and CI caught it.
- The test now also reads every other value, each text style's face, size, weight and line, each shadow in each mode, and measures each text and border sample again from the two colors drawn.
- A text style's row shows its largest size. The engine's mobile file holds a smaller one for fluid styles, named only in the row's purpose.
- Review found three places where a page said other than the engine, with the suite green: a mode's own sentence (a lower floor in dark), `textCase` read as `textTransform`, and a gradient rebuilt from its stops, which loses its kind and color space. The test had compared values, not what the page says or draws around them. A sample's fallback faces were the same fault: the code face fell back to a sans.
