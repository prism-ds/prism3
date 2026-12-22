## (2026-12-22) — The test stand-in keeps a slot that leaves its component, as Figma does (#5047)

**What changed.** `slotsMove` in `component-shim.ts` models what a live scratch-file test measured: a native slot in a loose
frame keeps its layer id and its type, its property reference reads `null`, and the reference is back once the slot is in its
component again. An in-place update also puts a new frame into the member before it moves kept layers in (`adopt.attach` in
`build`). No drawing changes, and no set is offered an update.

**What it does not fix.** In live Figma, #5726's update gave Banner's slot a new layer id in all 10 members and listed 10
`ABSENT` notes. This branch first blamed the loose frame. The measurement rules that out: on the corrected stand-in, the old
order keeps all 10 ids and lists nothing.

**What is known.** On the update path nothing reads the slot's `null` reference. The executor makes a kept slot again in one case
only: the check read the slot as edited by hand and Overwrite was chosen (`adoptions` skips an edited child, so `toSlots` makes a
new slot). #5753's false reading could cause that, if the as-built record was taken while the reference read `undefined`. The
other candidate is the wire loop, which rewrites the slot's `visible` reference on every update even when it is already right.
Neither is confirmed live, and neither explains the `ABSENT` notes. The live check is in the PR.

**For whoever re-verifies.** The kept-slot arms pass under either order, so they are not evidence for the new one.
