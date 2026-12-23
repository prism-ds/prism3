## (2026-12-23) — September and October move to the archive, and the fold says when the next move is due (#6046)

**What changed.** The progress log's September and October entries (856 of its 1,464) move, unchanged, to `docs/progress/archive/2026-09.md` and `2026-10.md`. The log goes from 6.2 MB to 1.7 MB. No entry was edited, dropped or reordered: the log and archive hold the same 1,941 sections, in the same order, with the same hash before and after. The PR has the command.

**Why it was missed.** The rule said entries move out after about a month, and nothing prompted anyone. `fold.ts` now prints `ARCHIVE DUE` with the months to move when the log holds an entry from before last month, in a dry run too. It only prints. The move stays a PR of its own, because `lint-progress-order.ts` can prove a pure move only when the diff holds no other change to the log.

**Not waiting for the fold.** The issue asked for the pending fold to run first, since both write the log. They touch opposite ends of it: the fold adds at the top, the archive takes from the bottom. A dry run of the fold over the shortened log makes the same plan.

**The measuring tool runs again.** `tools/forward-claim-check/measure.ts` read the same files and exited 1 for three stale assumptions:
- it counted subsection headings, which carry no date, when asking whether the log is a dated journal. It now counts entries;
- it looked for a sentence `CLAUDE.md` no longer has. It now reads the one that replaced it, "don't align it with the engine";
- one register entry named a sentence that has left `apps/studio/src/main.ts`. The entry is gone.

No emitted token moves and no engine version change.
