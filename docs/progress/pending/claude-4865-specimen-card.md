## (2026-12-04) — The Animation styles table's specimen card can be seen (#4865)

Found by the #4828 Mac check. Each specimen card was the swatches set's `type=default` member with its layers hidden, painted `CELL_FILL` (white), with no stroke. It sat in a white cell, so it couldn't be seen, and playing it showed only the selection box moving. Owner decision (2026-12-03): a light gray fill with a thin border, from the style guide's own colors, not the brand's.

**No new value.** The fill is the style-guide cell's `secondary` ground, #F7F7F7. `style-guide-cells.ts` now exports it as `SECONDARY_CELL`, and the cell set and the card read the same constant. The border is `GRID_LINE`, the table's 1px #E0E0E0 row line, drawn inside as the grid specimen's frame draws it. Inside means the 48×48 card keeps its size. The effect and gradient specimens still use the white card: an effect card's shadow is what shows, and a gradient fills its cell.

**Test.** Section 45 of `test-style-guide.ts` reads every row's card (32 pattern rows and 3 style-guide-only rows) against hand-typed paints: fill `SOLID 247,247,247`, stroke `SOLID 224,224,224`, weight 1, `INSIDE`. Two mutations fail it by name, `45 #4865 card`: the fill set back to `CELL_FILL`, and the stroke removed.

**Existing files.** The drawer change moves no row, so a table drawn before this still reads as drawn and current, and Update file doesn't list it as due. To redraw it, add Animation styles again in Docs › Style guides, then run Update file with Style guides ticked. A queued table is drawn whether the file holds it or not (#4762, finding 1 a).

**No executor bump.** The style-guide drawer isn't reached from `write-components.ts`, so `lint-executor-revision.ts` and `lint-executor-reach.ts` owe nothing, and both pass.
