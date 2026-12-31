## (2026-12-30) — Old labels under an earlier set name are cleared (#6971)

**What changed.** The furniture draw and its dry run take labels and backdrops tagged with the set's own id and an
earlier name of its component, when each is one of the pieces the old draw made (`formerFurniture`,
`canvas-furniture.ts`): same word, position and size, the backdrop behind the set, one piece to a place.

**Why / what a diff cannot show.** #5629 renamed `flush-icon-button-neutral` in place, and furniture is cleared by the
def in its tag, so its 22 labels and backdrop stayed. There is no record of what a draw wrote, so the old draw is worked
out again. The combine interleaves the two tones' rows, so the current layout is not where the old pieces are: the old
grid is the neutral members packed back together. A restyle is not read. Whether a restyled piece should be removed at
all is held for the owner (Q-6971 on the issue). A copy moved into a frame or to another page is removed by an older rule
this does not change (#7009). Checked in the shim only.
