## (2026-12-28) — A tick in Updates ends a row's hold for good (#6788)

The tick did clear the hold: it wrote `own[row] = true`. The finished run then used the tick up by deleting it
(`picksAfter`), so the row fell back to the list-wide `cleared` that "untick all" had set, and was held again. The new
check was not at fault. A component line did the same, and so did the sweep at an opening, which dropped the tick of a
row that had gone.

A used tick is now `null` in `Picks.own` rather than absent: nothing is written again, and the row follows its default
even under a clear. A new clear drops the nulls, so it holds every row again. Deleting `cleared` after a run was the
other option and is wrong: it would tick every row the person left out.

That exposed a second defect, on `main` for a list never cleared too: the recount held from before a run still said
"Theme is due", so the Queue drew Theme ticked straight after writing it. A clean `apply-result` now takes that off the
held recount (`host-session.ts`). Some chrome arms had leaned on the stale count for "Theme is due again"; they now say
so with a later count and open the drawer over it.

### From review: an added set run with the drawer closed

A run's build clears the set's queue key, and with the drawer closed the panel read that as a person taking the set out,
so it forgot the pick, the used tick with it. A set a finished run carried out (`builtByRun`), or one the file's read
holds, now keeps its pick; only a set that left the queue unbuilt is forgotten. The run's own record is needed: the queue
answer at a run's end can arrive before any read that holds the set.
