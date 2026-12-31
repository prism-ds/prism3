## (2026-12-31) — Old labels under an earlier set name are hidden (#6971)

**What changed.** Labels and a backdrop tagged with the set's own id and an earlier name of its component are hidden and
untagged, never deleted (Q-6971 B, owner decision 2026-12-31). Which ones qualify is #7009's rule (`drawnPieces`), run
over those pieces (`formerPieces`, `canvas-furniture.ts`). The check reads them before it writes, and says how many.

**Why / what a diff cannot show.** #5629 renamed `flush-icon-button-neutral` in place, and furniture is cleared by the
def in its tag, so its 22 labels and backdrop stayed. Two things are added to the shared rule for an earlier name only.
A set an earlier update already combined is laid again, so its old grid is the members holding one value of the added
axis, packed back together. And with no record of the draw, a label is held to its size as well: a column label as tall
as its template and as wide as its column or words, a row label as wide as its words and what the template has beside
its text, a backdrop behind the set. With no tag, no later update and no Clean up finds a hidden piece. Kept, so the
captions double: old pieces left by an earlier update that also changed the variants' sizes. Checked in the shim only.
