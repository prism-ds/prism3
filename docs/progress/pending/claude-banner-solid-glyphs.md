## (2026-12-19) — Banner tone glyphs go solid (#2925)

**What changed.** Banner's four tone parts draw `status-<tone>-solid` instead of the line forms. Toast, FieldMessage and Progress stay on the line forms. The geometry gate's per-part table, the Banner glyph arm and the `icon-slots.json` `usedBy` arm are typed from the decision, and the component-surface baseline moved through its own `--accept`.

**Why / what a diff cannot show.** Owner decision Q2 A (2026-12-19, #5052): the solid glyphs shipped in #5132 with fallbacks to the line forms, so a brand that draws only the line glyph still gets a glyph on Banner, and a brand that draws the `-solid` art replaces the Remix forms in place. No ink or ground token moves, so there is no contrast math. The one thing to re-verify is `usedBy`: `status-danger` loses `banner`, and each `-solid` name gains it.
