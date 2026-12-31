## (2026-12-29) — A sizing mode Figma turns by itself isn't read as somebody's edit (#6864)

**Seen in real Figma on 12-29, after #6869.** Tabs and Search field update. Accordion's 32 due variants were still left, on an untouched file. The layer
wasn't the nested arrow but the plain frame around it, `header/titleRow/leadingIndicator` or `trailingIndicator`. It hugs across and fills down. When the
update shrinks the arrow, Figma turns its `counterAxisSizingMode` from `AUTO` to `FIXED`; it still fills.

**The cause.** On a side that fills its parent, a layer's own sizing mode says nothing: its size comes from the parent. Prism3 compared it anyway.

**What changed.** Where only such a mode differs, a layer isn't read as changed (`filledModes`, `member-baseline.ts`): in the record, so in the check before
a set's write and in every later check, and in the look a run takes between its own writes. It covers either side of any layer, nested parts included. A
layer somebody sizes or sets to hug no longer fills, so `layoutSizing…` says so.

**The format of the record is unchanged.** The layer is hashed again with the mode the other way, and compared both ways, as #5648 does. So an earlier record
holds, and Accordion's false marks go by themselves: they hold the frame's hash from before Figma turned it.

**The false marks on Tabs and Search field stay** until Overwrite, or a restore. Search field's record says only "edited", which a real edit says too.

**The trap.** `test-nested-meanwhile.ts` sets the turned mode by hand, since the stand-in doesn't lay frames out.
