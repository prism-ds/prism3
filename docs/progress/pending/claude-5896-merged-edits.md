## (2026-12-27) — A set waits where an update would merge away a variant edited by hand (#5896)

**What changed.** When Prism3 retires an option (Link's `selection`, Nav item's and Page nav's `size`), an update merges those
variants into the ones that stay and removes them. The hand-edit check read only variants the plan still has, so an edited one
was removed and nothing said so. It now reads merging variants too. Where one was edited, or can't be checked, the whole set is
left as it is, and the check and the result name the variant. Overwrite merges it (owner decision Q-HE7 A, which replaces
Q-HE5 A).

**What a diff can't show.**

- **An earlier build moved the variant out of its set.** Twice in a real file it read untouched variants as edited: 64 of
  Link's, and a Nav item. A wrong reading then left a page of loose components. Now it costs a wait.
- **The first misreading** was the run's own: it writes nested sets first, and the record holds a nested component by name. A
  nested component that reads the same in the variant it merges into is no edit.
- **The second is inferred, not seen.** `setByHand` (#6451) takes any field off Figma's assumed default, or one Figma won't
  read, as a person's. The stand-in gives most of those fields no value, so no test could show an untouched layer in Figma
  reading as untouched. Now such a field counts only where the variant that stays doesn't hold the same (`setByHandOver`).
  A layer that one doesn't have, such as Link's bar, is compared with all of its layers. `host's own/…` in
  `test-merged-edits` gives every layer an odd or unreadable field. If the cause was another, the run log now names it
  (`logMerging`).
- **Merges come first in a set's write.** Every wait is taken before the last look, and nothing is awaited between that look and
  the merge, so an edit made during the run can't fall in between, and a set that waits is never half written.
- **In doubt, it waits.** A record that may hold an edit as built, none, or an update that stopped part-way all count. An edit
  accepted before #5862 left no mark, so where only `size` differs the two variants are compared (`unlikeTwin`).
- **An edit on the variant that stays is its own,** and no reason for the set to wait, where that one's record shows it.
- **`test-update-apply.ts`'s Nav item `state` arm** changed what its variants read after they were recorded, so they read as
  edited. It records them again now, as a host with that field would have.
- **Inside a nested component there is one rule: the same in both, or the set waits.** No record holds what is set there. An
  earlier version tried to say whose edit a difference was, and merged away a bold label where the other one was italic, and a
  recolored icon where the other one was red. Now every field Figma lists is compared by value (`setInside`, `insideOdd`). Left
  out is only what is shown to be nobody's edit: a value the nested component's own layer has too, which is how type differs by
  size, and a measure Figma works out. The cost: an edit inside the one that stays makes the set wait as well.
- **Outside one,** the two variants are also compared on what no record holds: scroll direction, guides, letter case, a layer's
  place, the opacity of a bound color (`UNHELD`, `placedAs`, `tints`). A nested component's size is passed over only where each
  variant nests its own.
- **`test-merged-edits-each`** crosses each kind of edit with where it is and which variant has it. `merged-edits-world.ts` is
  the file both suites read.
- **A field Figma won't say on either variant is no edit,** or every old file would wait. The run log now names each one
  (`logUnsaid`), so the live run can look for them.
- **Still not seen** when it's the only change: the guide lists them.
- **A nested component Prism3 renamed or merged is no edit,** in this run or a later one (`withRenamedMains`, #6339). The live check
  found a Nav item variant nobody had touched kept as edited, because Link had merged under it while its set waited. The record
  names a nested component by name. It is read back through the rename ledger and never rewritten, so it holds after a stop, over
  several updates, and in a file an older build updated. A merge entry now lists the values it merged away (`gone`), since the
  record may still name one. #6339's first try was held back because an edit made during a run could read as none: a record of
  one no longer keeps a hash that an earlier name explains (`recordLeft`), and a turned or blended instance is never read back.
- **A nested set waits for every variant Prism3 built that uses what it would merge away, unless the same run rewrites that variant**
  (`holders`). Link merged its current-page variants while Nav item waited, so the waiting current item lost its bar, though the set
  itself was never written. The first version asked which sets hold Link, and let through each reason nobody had thought of: a refused
  set, one renamed by hand, a variant kept as edited. There a switch somebody made was undone, and nothing said so. Now it starts from
  the instances and needs a reason to go on. `left out/each` lists 13 of them. Two are let go, and said: a set somebody turned off, and a deprecated variant.
- **A variant moved out of its set is named, not held** (`loose`). Moving it out is what the row advises, and what lets the sets go on, so
  holding Link for it would never end. But what it nests is still merged away, so the check and the result name it, and say to
  detach that instance to keep it. One moved out once the run began holds Link until the next check, since nobody was shown it.
- **Figma goes on listing the instances inside a deleted component** (JOB 181, live). It has no parent and is on no page. So a variant the
  update itself had merged away read as one moved out of its set, and Link's row asked for something nobody can do. Everything that
  counts, names, moves or waits for placed copies now reads them through `live-instances.ts`, which leaves those out: the slot and
  nested carries, the combined sets, the icon and size counts, and the merges. One is left, since it is executor code and only miscounts (#6792). The test file lists them as Figma does.
- **The panel never asks about a set whose updates are off,** so to `holders` it looked like one left out of the run, and the row said to
  update both together. Its own switch is read now. The tests had only asked about every set at once.
- **Why a set waits isn't in its hash** (#6824). It depends on which sets were asked about. Studio checks again without the ones held back,
  read Link as changed in the file, and ended the whole run, with nobody having edited anything. The hash now has only what the update
  changes beside the set, read off the file alone. The apply works out the wait for itself. `held back/…` asks through Studio's own
  `recheckHolds`, in both directions.
- **Each true thing is said whenever it is true** (`mergeNotes`). The check named what an update changes beside its set only where nothing
  made the set wait, so with Overwrite in the same run a moved-out variant changed unnamed. The wait, what changes beside it, and each
  reason a set holds another are now said side by side, in the check, at the merge, and where a run stopped. `table/each` crosses waiting,
  moved out, Keep or Overwrite, and which sets are ticked: every row keeps a switched Link or names it before and after.
- **The rule for a recorded name works forward, from Prism3's side only.** Two versions of it read the recorded name back and then tried to prove
  nobody had switched the instance. Each used something from the file (its defaults, its option names), and each merged away a switch
  by hand: once to the plain Link, once in a Link whose option somebody had renamed. Now `landsOn` works out where Prism3 puts a
  component it once called by the recorded name, from the rename ledger and today's definition. It counts only where the instance
  stands exactly there, which is where an untouched one ends, so nothing is lost where they agree. The file can only say no.
  **What waits now that didn't:** variants around a set a stopped run left half merged, or one not on today's names yet.
  `class/…` in `test-merged-edits-nested` holds it over every way a name changes, and over sets a person renamed or reordered.
- **One question for an edit made during a run** (`ownSince`): asked of a set before its own write, and of the sets around it before
  the ones they nest merge. Two versions of it disagreed, over Overwrite and over an edit no hash holds. A variant the check had listed is compared whole there
  too: a switch of what it nests was missed.
- **The stand-in** now lists the instances other sets nest of a Link variant, so a merge re-points them, and gives a variant
  property its default, as Figma does. Without the first, neither fault could show.
