## (2026-12-30) — An icon Prism3 switches isn't read as somebody's edit, and one somebody chose stays (#6953)

**Seen in real Figma, JOB 200 row 5.** The file's own `icon/search` was renamed, so Update drew Prism3's. The next update of Search field switched the
icon in all 84 variants, wrote nothing else, said they "changed while the update was running", and then called all 84 edited at the leading icon.

**The cause.** The update moves the default of the set's swap property. Figma then switches the icon in every variant at once. The run compares each variant
before and after its own set-wide writes, and the icon's layer now showed another component. That was read as an edit. The stand-in moves the default and
leaves the variants alone, so no test saw it.

**What changed, in three parts.**

- **The switch is Prism3's.** After the run moves a default, a layer that shows exactly the new icon isn't compared (`switchedIn`, `run-edits.ts`). One that shows
  another icon, or has a look it didn't have before, is somebody's.
- **An icon somebody chose holds the default.** With Keep, the run doesn't move a default when a layer it keeps was swapped (`ownSwaps`, `update-apply.ts`).
  It moved it before, so a choice the check had named as kept was put back. A layer kept for anything else, a fade, doesn't hold it.
- **A renamed icon isn't a swap** (`renamedByHand`, `member-baseline.ts`), while no component has the old name and the other isn't one Prism3 made. The record
  holds a component's name and not its id, so once Prism3 has drawn a new `icon/search` nobody can tell the two apart.

**The order therefore matters.** Rename, then update Icon and Search field in one run: Prism3's icon goes in. Update Icon alone first, and Search field keeps the
renamed icon as somebody's choice until Overwrite.

**Not seen in real Figma:** whether Figma drops anything set on the layer when it switches it. The layer's place isn't compared after a switch, for that reason,
so an icon somebody resizes in that same second is written over.
