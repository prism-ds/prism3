## (2026-12-27) — Skeleton's circle is locked 1:1, and a resized Skeleton keeps its size (#4392)

**What changed.** `builtSize.lock` (DRAFT name) lists the members that keep their built proportion, and Skeleton names `circle`. The plan carries `aspectRatio: 1` beside the 40 by 40 it already had, and both executors lock the box at that size. The part note about holding Shift is gone. `EXECUTOR_REVISION` is 107, and it reaches Skeleton only.

**Decisions applied.** #4109 OD-S6 A: the circle is locked 1:1. #4295, held decision 1 A: this follow-up. #5484 Q-HE8 A: a resized layer is listed like any other edit, applied here to Skeleton's own members only.

**What a diff cannot show.**
- **The lock alone would have shrunk the circle to 1 by 1.** The executors set a proportion by resizing to `ratio` by 1 and let a bound width or height grow the box back. Image binds one. Skeleton's circle binds neither, so nothing would. A check on the proportion passes either way, so every test here reads the size as well.
- **The proportion is not a second number.** It is the built width over the built height, so the lock can't disagree with the size. The validator refuses a lock on a member with no built height.
- **A resized Skeleton was put back with no word.** The as-built record leaves sizes out, because a theme change moves them, so a 64px circle in the set read as untouched. That is #6294, and it is on `main`. This revision makes every Skeleton due, so it would have undone those edits in every file. A member's size is now compared with the one its plan builds, on each side that is fixed and that no variable sets. Only a size somebody accepted is stored (`Baseline.size`).
- **It is read for Skeleton only (`KEEPS_SIZE`).** Reading against today's plan is safe only while the built sizes have never changed. Skeleton's haven't since it was added. Dialog's and Banner's have, so an untouched one in an old file would have read as edited.
- **Storing every member's size was tried and dropped.** It put a new value in every set's record, and the reach check read every set as redrawn.
- **A kept circle stays unlocked** when it was resized before this version: the update leaves that box alone whole.

**Limits.** The stand-in keeps a lock but doesn't resize one side with the other, so whether a copy resizes evenly is a live step. So is what Figma does to a copy already stretched to an oval when its main component gains the lock. Position, layers inside a member, and every other set stay on #6294. So does a Skeleton resized in the moment a run is writing it, with nothing else changed on it: the run doesn't see that.
