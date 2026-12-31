## (2026-12-30) — An icon Prism3 switches isn't read as somebody's edit, and one somebody chose stays (#6953)

**Seen in real Figma, JOB 200 row 5.** The file's own `icon/search` was renamed, so Update drew Prism3's. The next update of Search field switched the
icon in all 84 variants, wrote nothing else, said they "changed while the update was running", and then called all 84 edited at the leading icon.

**The cause.** The update moves the default of the set's swap property. Figma then switches the icon in every variant at once. The run compares each variant
before and after its own set-wide writes, and the icon's layer now showed another component. That was read as an edit. The stand-in moves the default and
leaves the variants alone, so no test saw it.

**What changed, in three parts.**

- **The switch is Prism3's.** After the run moves a default, a layer that shows exactly the new icon isn't compared (`switchedIn`, `run-edits.ts`). One that shows
  another icon, or has a look it didn't have before, is somebody's.
- **An icon somebody chose holds the default.** With Keep, the run doesn't move a default when a layer it leaves was swapped (`ownSwaps`, `update-apply.ts`),
  on a variant it writes or on one it skips whole: the switch reaches both (review of #6960).
  An icon accepted as the baseline holds it too, on an up-to-date variant as well: it agrees with its record, and only the record's `accepted` list (#6969)
  says it is somebody's. The list names the layer and not what was accepted on it, so an accepted fade holds the default as well. The
  variants the run writes still each take Prism3's icon.
  It moved it before, so a choice the check had named as kept was put back. A layer kept for anything else, a fade, doesn't hold it.
- **A renamed icon isn't a swap** (`renamedByHand`, `member-baseline.ts`), while no component has the old name and the other isn't one Prism3 made. The record
  holds a component's name and not its id, so once Prism3 has drawn a new `icon/search` nobody can tell the two apart. Nor from an icon of somebody's own whose
  original was deleted. So the check and the result name each icon taken as renamed, its variants, and how to keep it (`renamedIcons`).

**Two icons of one name** (review of #6960). The default was looked up by name and the last component in the file won, so a brand's own `icon/search` gave way
to a copy on another page, and with both of one name the record saw no change. Now a name held twice moves nothing, as in the build, and the result says so (`iconsTwice`).

**An icon under another of Prism3's own names** (`icon/copy` where `icon/search` was) isn't taken for renamed: somebody chose it, and it stays a kept edit.

**The order therefore matters.** Rename, then update Icon and Search field in one run: Prism3's icon goes in. Update Icon alone first, and Search field keeps the
renamed icon as somebody's choice until Overwrite.

**What it can't keep:** an icon accepted as the baseline before #6969. Its record holds it as Prism3's own, with nothing to say otherwise.

**Not seen in real Figma:** whether Figma drops anything set on the layer when it switches it. The layer's place isn't compared after a switch, for that reason,
so an icon somebody resizes or places anew is written over, where that falls between the run's two reads of its variant: before the set's own
writes, and after. Every variant is read in between, so on a large set that is longer than a moment.
