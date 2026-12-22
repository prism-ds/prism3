## (2026-12-22) — Docs › Style guides has one choice: None, All tables, Chosen tables (#5410, #5411, #5413, #5402)

**What changed.** The file keeps a choice for its style guides. All draws every table, one added later included; Chosen keeps the tables added in Docs; None draws none, and Clean up then offers the drawn tables nobody has changed. A kept table deleted by hand is drawn again. The agent's `style-guide-select` takes the same choice, and `update-file` lists and draws the tables the panel's Queue does. Usage panels keep their one-way add for now: their None and Chosen are the rest of #5410 and #5411.

**The queue and the choice are two things.** The add's queue (#4762) means "draw these again", so an option changed in Docs reaches tables already drawn; a run empties it. The choice's list stands, and is how a missing table is known to be missing. Making the queue itself permanent would have redrawn every added table on every run.

**A file from before this** has no choice, so it reads as Chosen over the tables it holds or has queued: it keeps what it had and gains none. The choice is written at the end of its next run, never on open, since opening should not write. Until then a table deleted by hand stays gone, as before.

**Two ways a designer's work could have been lost, both held by tests.**
- The table's fingerprint leaves the Name cell out on purpose (owner decision 15), so a table whose only edit is a row named by hand reads as unedited. Clean up under None reads the names too.
- A run found its table by key alone. With the original deleted, a designer's copy on the same page was the only frame with that key, and the run drew over it. Bringing deleted tables back would have made that common. A copy whose mark names this page and another frame is now never the table; one pasted from another file is still updated in place, as before.

**Trap.** None reads every drawn table whole to find the untouched ones, so the catalog carries `removable` only then.

**The Name column has its own print (#5798 review).** A table's print leaves the whole column out, so a retyped "Name" header or a restyled Name cell read as unedited and Clean up offered the table. Each draw now records that column too, and only `untouchedTables` compares it, so a redraw treats those edits as it always has. A table with a Name column drawn before this has no such record and is never offered.
