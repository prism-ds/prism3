## (2026-12-14) — The scan on open says it is reading, everywhere the Updates drawer can be (#5190)

On a large file, the scan after opening the plugin (the ledger read, the file read and the hand-edit pass) held the
thread for a while, and the drawer said why only until the file read ended: the hand-edit pass, the longest step, said
nothing. The owner's decisions of 2026-12-14: the existing "Reading this file…" and no new string; the read shows on the
right rail and in the minimized strip, as an Update file run does (#4992 S3).

- **Measured first** on the template stand-in (`test-open-large-file.ts`, 74 sets, 81 pages): the hand-edit pass is
  about 19 s of the scan's host time, the file read under 1 s, the ledger read no host calls. No turn makes more than
  5627 host calls (about 56 ms at 10 µs a call); the pass already hands the thread back per member. Before and after
  numbers are in the PR.
- **Performance.** Each of the three steps now starts in a turn of its own (`open/step-turns`, an ordering, not a time).
  The hand-edit pass reuses the file read's answer (`lastRead`, kept and dropped with `presentCache`) instead of
  loading and searching every page a second time: `open/one-read` reads each page searched once.
- **Not deferred: the hand-edit pass.** The drawer's status words, Components' statuses and the Update check's kept
  reads (#3313) all come from it, so deferring it would change what the drawer shows after the scan. Its total cost, about
  1.34M host calls on the template, is filed as #5386.
- **Feedback.** The host posts page 0 again as the pass starts (the read with no page count) and a `finish` reading as
  the scan ends, in a `finally`, so a failed read or a write that ends the pass still ends it (`open/read-progress`,
  `open/read-ends`, `open/error-ends`). The panel clears the read on that `finish` (`readHeard`), not on the file read's
  answer. The drawer's head control folds the read into the rail (ring by pages, "Reading this file…" down the rail, no
  Stop), and the minimized strip says "Reading this file…", with the page count when there is one (chrome `5190`).
- No new words. RTL is deferred with the rest of the drawer (#4823).
