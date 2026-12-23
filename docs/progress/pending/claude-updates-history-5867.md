## (2026-12-23) — History in the Updates drawer is cards, with one mark and one word a run (#5867)

**What changed.** Step 4 of #5867's build brief. Each day in History is a white card and each run a row like the Queue's: its mark in the checkboxes' column, its name, one gray line with the time, "Agent" when an agent ran it, and what it did, then one word and a chevron. "Failed" is red. A run's receipt is cards too, opening on the run's verdict.

**Decisions this replaces.** Approved by the owner on 2026-12-22 (Q5867.1 A): the row's tile and its Agent and time columns (#5198 slice 5), so #5439's rule that History draws the Queue's tile for Set up file has nothing left to hold, and its test is retired. #5872's narrow grid goes too, because the time and Agent are on the second line at every width; its test for overlap and a 120px text column stays.

**What a diff cannot show.** A row's second line says how long an Update file run took, or why a run failed, by the same reading as the status line (`reasonOf`). The verdict it used to say ("File updated with a warning") heads the receipt, where the `op-verdict` hook now is.

The running row's ring in the Queue shows at once now: each progress message redraws the row, so with messages coming quickly its wait never ended.

**A trap.** A receipt is drawn inside its day's group, so an open one must not leave that day's card around it, nor an empty card for each other day.

Screenshots, before and after: `docs/superpowers/notes/5867-updates-history/`.
