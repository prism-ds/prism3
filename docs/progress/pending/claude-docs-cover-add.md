## (2026-12-22) — A new file's cover is added in Docs, and Update file has a Cover row (#5414, #5415)

**What changed.** A new file has no cover until someone chooses "Add cover to file" in Docs › Cover. Update file then lists a Cover row while the cover is to draw or behind, and the row can be held as any other. A file that already has a cover keeps it. The agent's `update-file` lists the cover (`groups.cover`) and its confirm draws it.

**How a new file is told from an old one.** The old switch was on unless turned off, and any Docs save wrote it, so an old record's `cover: true` never meant that someone chose a cover. Such a record is read by the file itself: it counts as added when the Cover page holds a cover Prism3 drew, edited or not. That is the rule usage panels got in #4809. The answer is written by the file's next Set up file or in-place update, never on a read, so a cover deleted after that comes back.

**Null is a third answer.** Before the first read has looked, Docs does not know, and it saves its whole record on any change. So the panel's `cover` is null until then, and a save carrying null leaves the stored answer as it was. `false` therefore always means a person turned it off.

**A held row needed a flag of its own.** Every in-place update draws a due cover, whatever it was run for. Leaving out the cover step would not have held it, so the run carries `holdCover` and the apply drops the cover after its hash check.

**Trap.** Once added, the tab shows the old switch, which is the only way to turn the cover off again. Whether the cover should get a None like the other outputs is asked on #5414.

**Only the Cover tab sends the cover (#5799 review).** Docs saves its whole record, and a panel's copy can be out of date, so a save of a style-guide option could turn off a cover added from another panel. Every other save now sends null, which leaves the file's answer. Set up file also says a held cover is held, not that none is added.
