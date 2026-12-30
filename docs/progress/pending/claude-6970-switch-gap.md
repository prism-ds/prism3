## (2026-12-30) — A Switch row keeps its gap at its own width (#6970)

**What changed.** Switch.Row's gap moved from the row's `gap` to the text column's trailing padding
(`textStack.padding.inlineEnd`, the same `size.{size}.gap` token). The row is still centered and `space-between`.

**Why / what a diff cannot show.** Figma ignores `itemSpacing` on a `SPACE_BETWEEN` row, so at the row's own width the
switch touched the label. The test that pinned the gap (#3173) read the bound `itemSpacing`, which is what Figma ignores;
it now counts only what a spread row draws. An update of an already-built row was checked in the shim
(`gap6970`), not in real Figma. Other spread rows that bind a gap have the same shape and were not changed here.
