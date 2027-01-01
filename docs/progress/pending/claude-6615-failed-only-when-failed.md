## (2027-01-01) — Updates says Failed only when something failed (#6615, #6761, #6724, #6729)

**What changed.** `apps/studio/src/state/run-ending.ts` names how a run, a step or a write ended: done, warned, failed, stopped, asked or refused. Update file's run, its words and History's marks ask it, and only `failed` reads as a failure. The plugin marks a verdict `declined` where it turns a command down before writing.

**What a diff cannot show.** Failure was read off `ok` and the headline's mark in five places, so each new ending that was neither read as a failure. The same refusal is a failure for the person's own press and not for an agent's command: the person asked for a write that didn't happen, while an agent's declined command costs them nothing. The Updates button itself has carried no "Failed" since #5866: the words people saw are the card and History's mark, which is where these are now held.

Trap for whoever adds an ending: add it to the hand list in `apps/studio/test-run-ending.ts`, not only to `endingOf`.
