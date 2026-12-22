## (2026-12-21) — Update file offers to remove the icons nothing builds any more (#4100)

The last decided build in the icon map work (#5052): #3076 Q4 A's opt-in delete, widened by #5052 Q6 A to the six names
#5123 retired. It is the first component delete Update file makes, so what it refuses matters more than what it removes.

- **Two reads, and the second decides.** The check runs before the update re-points the generated components, so a mapped
  icon still has instances then. The check offers an icon whose only instances sit in a Prism3 component or inside another
  instance, and keeps one a designer placed. The apply judges each icon again after every set is written.
- **The count comes last.** The record, the description and the publish status are read first. `getInstancesAsync` is the
  last thing awaited; the component properties are read after it, in one turn with `remove()`, so nothing can arrive in
  between. A count that throws, or answers with no list, keeps the icon.
- **Silence is not proof.** The as-built comparison says nothing where an old record holds no artwork hash, and a
  description with no record reads as Prism3's. Both are right for an update and wrong for a delete, so both keep the icon.
- **An update must not turn silence into proof.** Update file upgrades old records before it writes (#5389), and that stored
  the hash of the artwork as it stood, redraw included, so the next check offered the icon. The upgrade now lists what it
  took on trust (`Baseline.unproven`), and the delete keeps an icon with anything listed. A bound paint's opacity, which an
  update reads as the theme's, keeps the icon too: a theme change can keep one needlessly, which is the safe direction.
- **Nor may any other record of an icon as it stands.** Capture baseline doesn't compare the artwork, and an update writes a
  fresh record of every icon it touches, so each could record a person's redraw, outline or link as built. Both now mark the
  icon first (`memberUnproven`), in a key of its own because the executor replaces the record. That also covers an edit
  accepted as the baseline, part of #5709, with no executor change. An icon redrawn while its instances are being counted is
  kept too: the delete compares it before and after, in the turn that removes it.
- **The limit is stated** (review Q5 A), on the row and in the guide: Prism3 can't tell if a glyph was only moved or rotated.
- **A property that names an icon is a use** (review Q1 A), as its default or a preferred value. Prism3's own icon swaps list
  every icon in the file (#4164), so those lists don't count, and the removed icon's key is taken out of them. A swap a
  designer added to a Prism3 set, a duplicate of one, and a set with updates off all count as the designer's.
- **The result survives a failure.** Each icon is guarded on its own and the result is filled as the run goes, so a throw
  after a removal still names what was removed.
- **A copy keeps its own guard.** Figma's Duplicate copies the stamp and the record. Once the original is gone, the usual
  test (the record names another member that exists) would read the copy as Prism3's on the next run. So an icon is removed
  only when its record names its own node.
- **The tick belongs to a list.** It holds only while the offer lists the same icons. Unticking Theme can change which icon
  map applies, and nobody agreed to that second list.
- **A gap the browser arm caught.** The panel's session copies `file-sets` field by field and dropped the new count, so the
  row never showed on a file with nothing due. Every unit test passed.
- **No executor change.** `icon-retire.ts` imports from the executor and is not imported by it, so `EXECUTOR_REVISION` stays.
- **Not covered:** a record a build before this one already upgraded or captured around a redraw reads as unedited, and so do
  the edits the record never held (a glyph moved, rotated or resized, a blend mode, a stroke's dashes or caps; #5709). Nothing here has run in
  Figma itself; the PR carries a scratch-file check.

Tests: `apps/plugin/test-icon-retire.ts` (through the real `main.ts`) and `test:chrome` section 4100.
