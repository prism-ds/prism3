## (2026-12-21) — Update file names the tables it could not place (#5144)

**What changed.** Update file moves a former page's style-guide tables with `relocateTables`, the function the style-guide run calls. That function returns the tables `placeAt` (#5136) could not position (a non-finite `x` or `y` is not written), and the style-guide run names them in its misses. Update file read only `moved`, so a table left where it was said nothing. The result now carries `unplacedTables`, and the verdict adds the style-guide run's own wording (`unplacedMiss`, the owner-approved copy) as a line, a `warn` cause, and a `· N table not placed` clause on a headline whose leading mark turns `⚠`. The run is not `ok`. The write still happens as before: the table moves to its page and keeps its position.

**Draft wording.** Pre-approved by the owner for this lane; listed in the PR's Ready comment. The line is the style-guide run's sentence with a full stop; the headline clause is `· 1 table not placed`.

**Proof.** `test-update-apply.ts` section "unplaced table": a destination page holding a layer whose height reads NaN makes the table's new `y` non-finite. Restoring the silent drop (the one line carrying `t.unplaced` into the result) fails `unplaced/apply` and `unplaced/verdict` by name.

**Executor.** Plugin plan and verdict code only: `lint-executor-revision` reports the executor's code unchanged, so no `EXECUTOR_REVISION` bump and no executor-reach entry.
