## (2026-12-30) — Old labels under an earlier set name are cleared (#6971)

**What changed.** The furniture draw and its dry run take labels and backdrops tagged with the set's own id and an
earlier name of its component, when each still reads as a draw leaves it (`formerFurniture`, `canvas-furniture.ts`).

**Why / what a diff cannot show.** #5629 renamed `flush-icon-button-neutral` in place, and furniture is cleared by the
def in its tag, so its 22 labels and backdrop stayed. There is no record of what a draw wrote, so "nobody changed" is
read from what a re-layout does not move: the label's words, the edge it sits on, the backdrop's left edge. A label
restyled by hand, or a column label slid sideways along its own row, is not told apart and is removed, as a redraw
removes this set's current labels. A set a person moved away from its labels keeps them. Checked in the shim only.
