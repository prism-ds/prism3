## (2026-12-30) — Old labels under an earlier set name are cleared (#6971)

**What changed.** Labels and a backdrop tagged with the set's own id and an earlier name of its component are hidden and
untagged, never deleted (Q-6971 B, owner decision 2026-12-31),
when each is one of the pieces the old draw made (`formerFurniture`, `canvas-furniture.ts`). The update's check reads
them before it writes and hands their ids to the draw.

**Why / what a diff cannot show.** #5629 renamed `flush-icon-button-neutral` in place, and furniture is cleared by the
def in its tag, so its 22 labels and backdrop stayed. There is no record of what a draw wrote, so the old draw is worked
out again, by #7009's rule (#7014): the same word, place, size and variant, not restyled, renamed or locked, one piece to a place, with
the laid-out sizes read back off the members' places when a theme changed them. `asLaid` and the restyle test are copied
from #7014 (the by-hand test at `bad6924b`, which also records each new draw; old-name pieces have no record). Kept, so the captions double: a set whose old pieces were left by
an earlier update that also changed the sizes, and the columns of row labels outside one that somebody changed. With no tag, no later update and no Clean up finds a hidden piece. A copy moved into a frame or to another page is removed by an older
rule until #7014 lands. A copy left exactly on top is hidden on a later update, once the piece under it has lost its tag. Checked in
the shim only.
