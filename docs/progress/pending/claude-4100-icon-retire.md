## (2026-12-21) — Update file offers to remove the icons nothing builds any more (#4100)

The last decided build in the icon map work (#5052): #3076 Q4 A's opt-in delete, widened by #5052 Q6 A to the six names
#5123 retired. It is the first component delete Update file makes, so what it refuses matters more than what it removes.

- **Two reads, and the second decides.** The check runs before the update re-points the generated components, so a mapped
  icon still has instances then. The check offers an icon whose only instances sit in a Prism3 component or inside another
  instance, and keeps one a designer placed. The apply judges each icon again after every set is written.
- **The count comes last.** The record, the description and the publish status are read first. `getInstancesAsync` is the
  last thing awaited, and `remove()` follows in the same turn, so no instance can arrive in between. A count that throws,
  or answers with no list, keeps the icon.
- **A copy keeps its own guard.** Figma's Duplicate copies the stamp and the record. Once the original is gone, the usual
  test (the record names another member that exists) would read the copy as Prism3's on the next run. So an icon is removed
  only when its record names its own node.
- **The tick belongs to a list.** It holds only while the offer lists the same icons. Unticking Theme can change which icon
  map applies, and nobody agreed to that second list.
- **A gap the browser arm caught.** The panel's session copies `file-sets` field by field and dropped the new count, so the
  row never showed on a file with nothing due. Every unit test passed.
- **No executor change.** `icon-retire.ts` imports from the executor and is not imported by it, so `EXECUTOR_REVISION` stays.
- **Not covered:** a component property whose default or preferred value names the icon, with no instance of it, is not
  counted as a use. Nothing here has run in Figma itself; the PR carries a scratch-file check.

Tests: `apps/plugin/test-icon-retire.ts` (through the real `main.ts`) and `test:chrome` section 4100.
