## (2026-12-22) — Update keeps a moved slot inside its component, so a stopped run leaves its switch working (#5047)

**What changed.** An in-place update puts a new frame into the member before it moves kept layers in (`adopt.attach` in `build`),
so a native slot never leaves its component on the way. No drawing changes, and no set is offered an update. `slotsMove` in
`component-shim.ts` now models what two live scratch-file tests measured: a slot that goes to a loose frame and back keeps its
layer id, type and SLOT property, and loses its `visible` link.

**What it is worth.** In the old order the link was lost at the move and written again by the wire loop, after the last member. A
finished update was right either way. One that stopped between the two left Banner's `rich body` switch doing nothing until the
next update, which repairs it. `#5047 slot link/stopped run` holds that, and is the one arm that fails in the old order.

**What it does not fix.** In live Figma, #5726's update gave Banner's slot a new layer id in all 10 members and listed 10
`ABSENT` notes. Live scripts have ruled out the loose frame, the `visible` write, and a slot read as hand-edited under Overwrite.
No known step explains either one. The trace that should settle it is on #5789.

**For whoever re-verifies.** The `#5047 slot stays/…` arms read a finished run, so they pass under either order.
