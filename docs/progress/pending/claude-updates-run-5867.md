## (2026-12-22) — A run heads the Updates drawer in a card, and an empty Queue has no dead button (#5867)

**What changed.** Step 3 of #5867's build brief. While Update file runs, the Queue opens on a card: what is running, a bar, one line counting the rows done, and Stop beside them, so the foot goes. Each row's status (a check, a ring, a dot, or the warning and error marks) stands where its checkbox was. An agent's run and a person's other writes use the same card, "Agent · Update file". The receipt's rows and verdict match. The empty Queue answers first, then shows the last check with Check again on its row, and has no foot. The foot stays when a set can't be updated, because it says why nothing runs, and when unused icons are offered for removal.

**Decisions this replaces.** Approved by the owner on 2026-12-22 (Q5867.1 A): the running list's disabled checkboxes and its foot (#5207), and the agent link's status above an empty Queue (#4992, drawing B7), which stays in History.

**What a diff cannot show.** What the step is doing ("Writing color variables", "Building variants…") moved from the running row to the card's one line, so a row never changes height as it starts. A set being updated isn't said there, because its row says it. A run and its receipt are their own scroll places: pressed from the foot of a scrolled Queue, the run used to keep that scroll and leave a focused Stop off screen at 380.

**A trap.** The running ring reads `--p3-tool-accent`, which the build types to named rules (`SCOPED_ALLOW` in `chrome/esbuild-plugin.mjs`). A new reader needs its entry, its canary there, and its row in section 4810's list.

Screenshots, before and after: `docs/superpowers/notes/5867-updates-run/`.
