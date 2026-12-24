## (2026-12-23) — Update file keeps what somebody changes while it runs (#5890, part of #5894)

**What changed.** An update read the file once and then wrote for minutes. Whatever a person did to a variant in between was
overwritten, a layer they added was deleted, and the finished variant was recorded with the leftovers as built. Now each
variant is compared with how it last read before its first write, after every wait inside its write, and before its record
and stamp (`run-edits.ts`). `EXECUTOR_REVISION` is 96, with an empty reach entry: nothing draws differently.

**What a diff can't show.**

- **Two outcomes, decided by whether Prism3 had written all of the variant.** Not all: it is left, keeps #5891's mark and
  record, and the next run finishes it around the edit. All: it is finished, and the edit is recorded as one. Leaving a
  finished variant would make an added layer hold it back for good, since an update skips a variant with one.
- **An edit is recorded against what it was made over.** Where the record can't show it (a rotation, or an edit on a layer
  this run had just written), the path takes a hash nothing matches, so it always reads as an edit. Undoing such an edit
  by hand doesn't clear it. Overwrite does.
- **Between the check and a set's turn, only what the record holds is compared**, because the sets written first move what
  a later set's instances read. An instance is compared on what was set on it, and on its component by the name this run
  gives it. So a rotation alone, made in that gap, is still reset, as one made before the run is.
- **An undo takes back Prism3's marks with its writes.** A variant without the build's own mark is left, never stamped.
- **The hard part was false alarms.** Every write Prism3 makes on a layer after the first look has to be claimed (`wrote`,
  `made`), or it reads as a person's. The last arm of `test-edits-during-run.ts` updates every set with nobody editing, and
  fails on the next one missed. Two more came from Figma and the run itself: a layer Figma gives a new id is found again by
  its path, and a property an earlier set in the run lost isn't an edit on the sets that nest it.
- **A redrawn glyph is compared by its share of the frame that holds it.** Figma redraws a glyph's vectors to scale when
  Prism3's writes change that frame's size, so the paths alone would read every such glyph as redrawn. The edit is recorded
  on the frame, as the as-built record's artwork hash is.
- **A pinned layer follows its parent.** Figma moves a layer pinned to the middle or the far edge when its parent changes size,
  so an update that only changed Button's padding read the pending spinner as moved by somebody, and left the variant
  unfinished. A layer is now where it was, or where Figma would put it. The test stand-in moved only scaled layers, which is
  why nothing failed: `pinsFollow` teaches it the rule.
- **And onto a whole pixel, which only a real file showed (JOB 172).** Nobody touched the file, and six Buttons were left as
  changed: their width changed by an odd amount, so the spinner stood half a pixel from the arithmetic. The place of a
  pinned layer is now read right before each wait and compared right after, never across Prism3's own writes, whose
  roundings add up and during which nobody can edit. Where its parent changed size inside the wait, up to a pixel is Figma's.
- **A renamed layer reads as gone and added**, with all it holds, as it does when renamed before a run. Layers put in another
  order while their variant is being written are still put back (#6204).
- **A layer Prism3 has finished is still looked at after every later wait in its variant.** Its parent goes on placing it, so
  how it stands is read again right before each wait and compared right after. Without the first read, Prism3's own placing
  of a focused field's caret read as an edit. The record is compared with the layers as they are then, not with the
  snapshot, which waits too. The reads this adds are the largest part of the change's cost.
- **A copy of a variant makes the set unreadable**, since it keeps the name. Made before the set's turn, it now refuses that
  set and the run goes on. It used to end the whole run.
- **The extra reads are paid for in part.** Each font is waited for once a run, and a text style a layer already has is
  applied once, not twice.
- **#5894: a set somebody else's build made meanwhile is joined**, not combined beside. Both checks read the file with
  nothing awaited before the write. Two people inside one sync delay can still collide, and #5966's mend covers that.
