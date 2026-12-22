## (2026-12-22) — Update file puts a new frame into the member before it moves kept layers in (#5047)

**What changed.** When an in-place update inserts a frame and moves kept children into it (`adoptions`, #2595, and `lifts`
into a gained frame, #5466), the executor filled the frame while it was loose on the page and only then put it into the
member. It now puts the frame in first (`adopt.attach` in `build`). `EXECUTOR_REVISION` 93, reach `[]`: no set is offered an
update for it, and no drawing changes.

**Why.** Banner's PR (#5726) is the first shipped plan that moves a native slot this way. In live Figma the slot had a new
layer id in all 10 members afterwards, and the update listed 10 `ABSENT` notes. The stand-in kept the slot's id, so the
tests passed.

**The stand-in.** `slotsLeave` in `component-shim.ts` is on for every suite: a slot moved from inside a component to outside
one, alone or inside a part, becomes a plain frame with a new id. Only the new id after a whole update was read live. That
the loose frame is the cause, that the slot turns into a frame on the way, and that a move inside the component keeps it are
inferred; the PR's live check answers them.

**For whoever re-verifies.** Only the insert path parked kept layers outside. Lifts into the member itself, re-orders and
`toSlots` already moved from one parent to another inside it. The kept-slot arms find the slot's column by search, so #5726
can add its text column without breaking them. #5726's two `slot leaves` arms describe the old order and have to go when it
merges this.
