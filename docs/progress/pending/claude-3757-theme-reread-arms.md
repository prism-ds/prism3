## (2026-12-17) — Update file: the Theme toggle's re-read has arms that fail without its two guards (#3757)

Tests only. #3757's mutations 5 and 6 (from the review of #3733, #3713 part 4) lived on the issue after #5337 took 1, 3 and 4.
Both guards were correct and nothing failed if either went. Section `3757` of `apps/studio/test-chrome.mjs` gains:

- **`#3757 reread disables`.** Nothing is due and Theme is unticked, so Update file is disabled. Ticking Theme leaves one step
  and an empty check scope, so `waiting` is false, and only `|| rereading` keeps the button disabled until the file reading is
  posted. A premise arm holds the first state; a third arm holds that it enables once the reading lands.
- **`#3757 reread asks late` / `reread scope`.** With Theme ticked and two sets due, removing Theme starts a re-read. No
  `update-check-request` goes out in that window, and after the new reading is posted exactly one does, over that reading's
  scope (`["select"]`). The first arm is the one `!rereading &&` guards; the second reads the request's `defs`.
- **`#3757 no hand choice`** (the #5337 review's nit): a blocked set with hand edits draws no `update-hand-choice`.

Trap for the next reader: the obvious arm for mutation 5, toggling Theme *off* on a file with nothing due, passes without the
mutation, because the run then has no steps and the button is disabled for that reason. The arm toggles Theme *on*.

### Mutations

Each after a `wip:` commit, then `git reset --hard`: `|| rereading` dropped from `go.disabled` fails `#3757 reread disables`;
`!rereading &&` dropped from the scoped-check guard fails `#3757 reread asks late` and `#3757 reread scope`; both light and dark.
