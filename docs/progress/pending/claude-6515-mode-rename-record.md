## (2026-12-30) — The design record says Update file follows a renamed added mode (#6515)

**What changed.** `docs/44` §9.1 and its row in `docs/42` are marked superseded in part by #5828, and §6.3
and §8's pointers say the same.

**Why / what a diff cannot show.** The decision's heading and text are left as made, because the heading is
what `lint-decisions-index.ts` matches. Two other renames were already on `main` beside #5828's, so the note
names them too: a mode that steps aside as `‹name›-2` (#5828; #5279 for one a person made; #6782 for one older than the mode
stamp), and the
Q-HC2 rename as a file opens. Update file still never follows a change to the name of one of the
engine's own modes.
