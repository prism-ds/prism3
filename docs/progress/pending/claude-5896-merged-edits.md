## (2026-12-23) — A variant edited by hand is kept when an update merges it into another (#5896)

**What changed.** When Prism3 retires an option (Dialog's sizes, Link's `selection`, Nav item's and Page nav's `size`), an
update merges those variants into the ones that stay and removes them. The hand-edit check only read variants the plan still
has, so an edited one was removed and nothing said so. The check now reads merging variants too, counts them and names them.
With Keep or Accept, an edited one moves out of the set and stays as its own component, with its instances. With Overwrite
it merges, as before.

**What a diff can't show.**

- **Why it moves out, and doesn't hold the set back.** It can't stay in the set: its axis is gone, and Figma can't read a set
  whose variants disagree on their axes (#1780). Refusing the set until someone overwrites would lose nothing either, but then
  one recolored variant stops every later update of that set.
- **It is moved, not copied.** A copy has a new id and key, so every placed instance, here and in other files, would still
  lose the edit. The node's own id and key are what they point at.
- **An instance inside a component Prism3 built follows the merge.** Left on the moved variant, nothing would put it right:
  the check for a nested instance on the wrong variant (`nestedMemberFaults`) reads only a main inside a set.
- **In doubt it is kept.** So is a variant with no as-built record, one an unfinished build was part-way through, and one with
  a description or documentation link of its own. An edit made after the check is kept even with Overwrite, since nobody was
  shown it: each one is read again before the set's first write, and again after Figma lists its instances.
- **It goes left of everything on the page.** A set grows right and down, and usage panels and specs sit below and beside it.
- **`test-update-apply.ts`'s Nav item `state` arm** changed what its variants read after they were recorded, so they read as
  edited. It records them again now, as a host with that field would have.
- **What still isn't seen** is what the as-built record doesn't hold: a layer's rotation, blend mode, position, and so on.
  #5862 lists those fields. When it lands, its stricter read (`recordKeeps`) can take the place of `ownWork`.
