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
- **Still not seen** when it's the only change: the guide lists them.
