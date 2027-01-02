## (2027-01-02) — A late History row waits for the next write (#7256)

`Docs › Draw specs › window-before · 4` failed once in CI. The row was right. `undo-step.ts` closes a write's step 300 ms
after its last write, and the run's History row is the panel's to send. When that took longer, the row became a step of its
own, and the first Cmd+Z after Draw specs or Clean up's Remove changed nothing on the canvas. Nothing was lost.

Now a row that arrives after its run's step has closed is held, and written with Prism3's next write or as the plugin
closes. The step still closes at 300 ms. The first try kept it open until the panel answered a question, and review showed
that a person's edit made meanwhile was then undone with the whole run, which costs more than the bug did.

The cost: until the next write the file's History lacks that row (the panel lists it), and a plugin Figma ends without
`close` loses it. A preview, or an agent's command through the panel, says no row is still coming, since messages keep
their order, so a write that sends no row does not hold a later one.

The Draw specs and Remove rows also waited a fixed 900 ms after the result; they now wait for that run's History row.
