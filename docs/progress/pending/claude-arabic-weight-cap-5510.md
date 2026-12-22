## (2026-12-22) — A brand's heaviest weight limits its Arabic too (#5510, Q-RC5 A)

**What changed.** A live check of #5774 found Brand B with regular Latin headings and bold Arabic ones. The Arabic cut now stops at the brand's `max` weight role, per brand and custom mode (`scriptWeightIn`, `emit-figma-script.ts`).

**Why / what a diff cannot show.**
- **Latin has no clamp to copy.** A "cap" is only the number a mode gives the `max` role, which Latin reads because its styles alias it. The Arabic mode held one literal, worked out from the base numbers, so no brand could move it.
- **The limit is never under Latin.** Prism3's Brand B sets `max` to 400 and leaves `strong` at 600, so a plain `min` would have made Arabic bold body text regular beside semibold Latin.
- **A moved cut is a `core` variable** so that the brand layer twins it like any other row that differs. Only moved cuts get one, so other files keep their bytes.
- **The script's font has no family twin,** and every reader that spells or loads a brand's cut looks one up. `spellScriptTwins` and `scriptTwinFaces` cover that for Apply Theme and the agent paste.
- **The style guide leaves the new variables out,** as it leaves Arabic out (#5818).
- **Not covered:** a brand or mode that moves a weight other than by its `max` still doesn't move Arabic.
