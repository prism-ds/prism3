## (2026-12-31) — Keep holds an edit on a layer an update renames (#6652)

**What changed.** With Keep, an edit on a layer the ledger renames, or on one inside it, stays. Before, the check counted it, the result said it was kept, and the update wrote over it.

**The cause was the issue's guess, in three places.** Every path a hand edit goes by is the one the file has. The apply renames the layers first (#2759), so `body/well` named nothing by the time anything asked. (1) The kept paths handed to the build. (2) The variant's record: the build puts a kept
layer's old hashes back by path, found none, and recorded the edit as Prism3's own, so the version after would have lost it even with the first fixed. (3) The check, which asks by path whether the update also changes the edited layer or rebuilds it. That is what
says what an edit holds back, and what skips a variant whose edited layer is rebuilt.

**The fix.** `renamed-paths.ts` moves a path to the new names. The apply moves the kept paths, the record and the in-progress mark in the turn the layers take their names, with nothing awaited between, so a run stopped at any point finds all of them under one set of names. The check keeps listing the file's
own path, since that is the name a person sees, and moves it only to ask its two questions. Nothing here changes what the build draws, so `EXECUTOR_REVISION` stays.

**Still over-reported.** Where the same version also renames the text property a kept layer is linked to, that layer's kept record has the property's old name, so it goes on reading as edited after the edit is undone. It errs toward keeping, and did so before.

**The trap for whoever re-verifies.** Look at the second update, not only the first: with the kept paths moved and the record left, the first one keeps the edit and the second loses it.
