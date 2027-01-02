## (2027-01-02) — A write's undo step waits for the panel's History row (#7256)

`Docs › Draw specs › window-before · 4` failed once in CI. The row was right. `undo-step.ts` closed a write's step 300 ms
after its last write, and the run's History row is the panel's to send. When that took longer, the row became a step of its
own, and the first Cmd+Z after Draw specs or Clean up's Remove changed nothing on the canvas. Nothing was lost.

Now `CLOSE_MS` ends in a question (`step-ask`) where the panel says it answers, and the step closes on `step-answer`.
Messages keep their order, so the row is in by then, and a write with no row closes as soon as before. A panel that never
answers is not waited for past `QUIET_MS`. A longer `CLOSE_MS` was rejected: it moves the race and widens the time in which
a person's own edit joins the step.

The Draw specs and Remove rows also waited a fixed 900 ms after the result; they now wait for the History row (`settled`).
