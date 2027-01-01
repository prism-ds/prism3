## (2027-01-01) — A layer somebody puts among a style guide's rows is kept (#7050, #6494, #7075)

**What changed.** A shape, image or frame with no words, put among a section's rows, on its stage or in a sample, is no longer deleted by the next run. The section goes to Earlier docs whole, as one somebody typed on does, and a new one is drawn in its place. A note or Dev Mode link on a copy of a section's heading is kept the same way.

**The loss.** A run draws a section's rows again and removes the old block. What tells it that somebody was there read words alone (#6896), since a row's colors and sizes can move with nobody touching them. That reason doesn't reach a layer Prism3 never drew.

**How a layer is told.** Each block already records its rows by layer id. A layer that isn't in that record and says nothing is somebody's; one that says what some row says is a copy of a row, as before. A sample is a frame, so the record now also counts what each holds, leaving out what is inside a placed component: an update can give that a layer, and nobody can put one there. A block recorded before this has no counts, so a layer put inside one of its samples isn't told until the section is drawn again.

**A note on such a layer** stays on it. The run used to name it as one it couldn't keep.

**`EXECUTOR_REVISION` 137** is its gate's ask, since the sheet's code changed. It names no set, so no component reads as due.
