## (2026-12-27) — A link on a usage sheet no longer fails Update file's check, and a set that can't be read waits alone (#6758)

**What changed.** What a run of text sets over its text style (`textStyleOverrides`) is read in one place, `overrideTypes` in `member-baseline.ts`, as a
plain string or as an object with a `type`. Three readers use it: the usage sheets' (`emphasisOf`), the variants' (`overStyle`) and the
style guides' (`overridesOf`). A set or a sheet that can't be read now waits, named with its reason, and the rest of the check goes on.

**Which shape is documented.** Both, on one page. Figma's typings and the type on its docs page say `{ type }`; the sample output on that
page shows plain strings, and plain strings are what a real file returned. The test stand-ins had followed the typings, so every test of a
linked sheet passed. They now take the shape from `text-override-shape.ts`, and `test-text-overrides.ts` fails one that types its own.

**Anything on a sheet but a link and its underline counts as an edit,** a kind Figma adds later and an entry in neither shape included.
Something is set and nobody can say what, so the sheet is kept or the set waits.

**A file an older build checked.** No print moves: the style guides already read both shapes, and their print of a linked, bold text is held
to the value the build before this gave. A sheet whose text had anything set over its style threw, so nothing was recorded or drawn for it,
and it is read afresh. On a variant, a string read as `undefined`, which counted as an edit whatever it was. Now a link alone is no bold,
italic or underline there. A variant with a link still counts as edited, because Prism3 puts no link on one and `setByHand` reads the link
itself. An underline still counts too, a link's own included: it can't be told from one a person set.

**The trap in "one set never fails the check".** Catching a set's own read was not enough. The step that spaces the sets on a page reads
every set there again, so the same bad set threw a second time. A page with something unreadable on it is now left as it stands. The
update's own pass over the sheets (`rerecordDocPanels`, `rerecordSpecPanels`, `recordBarePrints`) skips one it can't read, which keeps its record.

**The update reads a page twice more.** Before it writes, it notes what lies over each page's right-to-left row, and after, it moves that
row clear of what was drawn. Both read every node there, so one bad set or sheet failed the run, once after List item was written. A page
that couldn't be read first keeps its row where it is: with nothing noted, the row could move off a layer somebody put behind it.

**A sheet's tag that can't be read is not a missing tag.** Figma found the sheet by that key, so the sheet holds List item, named. The
stand-in's search now finds such a node too; it had refused, which hid this.
