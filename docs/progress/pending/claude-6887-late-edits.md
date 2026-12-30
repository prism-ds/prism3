## (2026-12-30) — A usage draw lets other people's edits arrive before it removes the old sheet (#6887)

**What changed.** Before the old usage sheet is read for the last time, the draw hands the thread back for half a second (`LATE_MS`, `apps/plugin/src/usage-draw.ts`). A first draw, which replaces nothing, doesn't wait.

**Why / what a diff cannot show.** On a real file, words another person typed on the old Button sheet while its replacement was drawn were lost, and in a second try on another sheet they were kept. A plugin reads the file as it is on its own computer, and the usage draw never handed the thread back, so an edit already sent could still be waiting to be applied when the sheet was removed. That is read from the code and fits what was seen; it isn't measured.

**The trap.** The wait lets in edits to the set as well. So what the examples show is noted before they are drawn, and the sheets are placed after the wait. Otherwise a variant removed in it, or a set moved in it, would be recorded as already drawn, and nothing would read as due.

**The limit.** This narrows the gap and can't close it. An edit still on its way when the sheet is removed can't be seen from here, whatever is read. The only way to close it is not to remove the sheet in the same run, which leaves a second copy of every redrawn sheet until the next one: the owner's call, on #6887.
