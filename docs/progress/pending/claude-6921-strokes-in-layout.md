## (2026-12-31) — "Strokes included in layout" set by hand is counted and kept (#6921)

**What changed.** Turning Figma's "Strokes included in layout" on or off on a variant, or on a box inside it, counts as a hand edit. Keep holds it, and Overwrite puts Prism3's back. Before, the update put it back and nothing said so. `EXECUTOR_REVISION` 131, with nothing redrawn.

**Beside the hashes, not in them.** The field was left out of the as-built hash on purpose (#4599): hashing it moves every built layer's hash, and every set in every file would read as edited. So the record has a small list of its own, `Baseline.strokesIn`, by path, as #6900 did for nested parts. Two records are compared only where both say.

**What an older record can't say, the plan does.** Every file from before this has records without the list. Prism3 has drawn the setting as its plan has it since `EXECUTOR_REVISION` 76 (#4599), and had it off on every box before. So where the record is silent, a value that isn't the one that build would have drawn is somebody's.
A variant drawn before 76 isn't read as edited for having its borders out of the layout.

**Where it can over-report.** If a later version changes the setting on a box, a variant whose record has no list, and that isn't updated before then, reads as edited there and is kept. It is named, so it errs toward keeping.

**Left out.** A grid, where Prism3 doesn't write the setting; a slot, for a record without the list; and a nested instance, where the setting is its component's.

**It also ends a size's silent removal.** A variant with only this change went with its size when Remove sizes turned off was ticked, and `update-a-file-safely.md` listed it among the changes that leave no trace. It is kept and named now, and off that list.

**The trap for whoever re-verifies.** The kept path's entry has to come from the old record, or be left out, never taken off the file: recorded as it stands, the first update keeps the edit and the second loses it (`strokes/next version`). An older record hides that:
#6969's list of accepted edits holds the path as well.
