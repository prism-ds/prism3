## (2026-12-28) — A Docs run says what it draws, and why it failed (#4882 PR 6, #6801)

**What changed.** Docs' Update file reads the file behind a short list of what it will draw, each row of the run says what it is doing, the result says what was drawn, one press saves one version, and a run that failed or was stopped says why on the row (Q-DX7 A).

**Root causes (#6801).**
- The Queue was drawn while Docs' run waited for its check, so a component due for its usage sheet alone read as a component about to be updated.
- Usage sheets are drawn after the update's own pass, in `settle`, which reported nothing. The panel heard `finish`, then silence.
- "33 sets updated" was the update's count of sets written to, which a drawn sheet is part of. The host now says when sheets were all it wrote (`usage`).
- Each part of a run saved a version before its first write. A press is one undo step (#6722), so the step keeps the version too (`undo-step.ts`, `kept`), and whatever ends the step saves again.

**Deliberate.** The waiting list has nothing to tick, so "press a control while it waits and the run is left to you" now applies only to the list a run that couldn't start leaves behind. The arms that pressed controls during the check moved there.

**Trap.** A `draw` reading is kept apart from the update's own reading (`StripRun.drawing`), so the count a stopped run reports is unchanged by it.
