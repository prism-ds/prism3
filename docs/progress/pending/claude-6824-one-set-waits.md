## (2026-12-28) — A set that can't be updated waits by itself, and the rest are updated (#6824)

**Seen in real Figma, on #5960's live check.** Somebody added a variant property to the nav item set. Its row gave a reason Studio
had no words for, and Update file stopped after four seconds with none of the other four sets updated, saying a set had changed since the
check. None had.

**The cause was two faults, and the added property alone brings both.** The nested Link that was switched as well has no part in it.

- **The words** were missing on `main` too. Studio matches the plugin's sentence, and nine kinds of sentence had no match.
- **The false change was #5960's, and it fixed that before it merged.** The panel checks the due sets, leaves out what can't be updated,
  and checks the rest again before it writes. #5960 had put *why Link waits* in Link's hash, and that reason depends on which sets were
  asked about: "nav-item can't be updated" became "nav-item isn't part of this update". It took no edit: holding back a healthy nav item did the same.
- **`main` had the same fault in another place, fixed here.** A set still under its earlier name (`page-nav-item`) was read as renamed only
  while it was in the run, so leaving it out changed page nav's hash. And page nav counted it as there while its own update couldn't run, so an agent's
  update rewrote page nav around it.

**What changed.**

- A set's hash holds only what is true whichever sets are in the run. What depends on the run (why it waits, what blocks it) isn't in it.
- **The plugin decides, set by set, at the write.** Studio used to compare the two checks and end the run on any difference. Now it sends
  what the person's check read of each set (`seen`), and the plugin leaves each one that isn't so any more, then checks again without it, so
  a set that counted on what it would add waits too. That also covers a change after the second check, which used to refuse everything.
- **No looser.** Two things are compared: the set itself with what its merges change beside it, and its place with what is due around it
  (against the last check, since a run's own earlier steps can move them). A change that belongs to no
  set, such as the cover, still refuses the whole update. An agent's confirm is held to the whole check, as before.
- **A page move is made only if the check listed it, and its owner is still what the check read at the moment of the move** (reviews of #6838).
  Any other set stays, whatever the reason. The move of sets off a former page used to read the file again and move every one. Three rounds of
  review each found one more reason for a set to stay (it waits, it has an earlier name, its updates were turned off since), so the reviewer
  turned the rule round: a move earns its place, and there is one list of what stays (`stays`, `update-apply.ts`). A move names the set as the
  file has it, so `moveOwner` says which component that is, old sets one took in included. A move outside the run is in the file's half of the
  hash, so one nobody was shown refuses the update, as before. `page-moves.ts` isn't touched, since it is part of the executor.
- A set that can't be updated has nothing due around it, so only its own content is compared. Otherwise Link, blocked because icon had
  changed, was told that it had changed too whenever its usage sheets were due.
- A set that waits no longer ends the run, so the steps after the update go on. A set not written for a reason nobody can name still ends it,
  which is what #3711 decided.
- **Nobody is told to update two sets together when one can't be.** #5960's repeated step 8 saw that in History. The panel now sends the sets
  under Can't update with the run, the ones its check couldn't read included, so Link says that nav-item can't be updated. That sentence ended
  "Its own line says why", and History has no line for a set that wasn't in the run, so it points to its row in Updates.
- **One list of reasons** (`update-reasons.ts`). Only that file can make a `Reason`, so a sentence written anywhere else doesn't compile, and
  a test in Studio reads the list and fails by name on one with no words.

**Tried and dropped.** The ids of every variant that uses a merged-away one were in Link's hash for a while, to catch a new use. Switching a Link
inside nav item then read as a change to Link. What a merge changes beside its set was then compared on its own, with a sentence of its
own. #5960 came to read that from the file alone and keep it in the hash, so that went too.

**A confirm's hash is longer:** 16 characters, a half for the sets and a half for the file. An agent only sends it back.

**For whoever checks this later.** A fill changed on Link also reads as a change to nav item, since nav item shows it. Both wait.

**What people do to a set, each tried** (`test-update-waits.ts`): a property added or renamed, a value added, a variant duplicated, a broken name or
one missing a property all make the set wait, with words. A reordered property, a locked frame and a switched nested component don't.
