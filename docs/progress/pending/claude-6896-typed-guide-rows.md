## (2026-12-29) — Words typed on a style guide row are kept (#6896)

**What changed.** A redraw threw away words typed on a row, with no copy and no word of it. The old rows now go whole into Earlier docs,
"(edited)", and new ones are drawn (owner decision A, 12-29).

**Why it doesn't use the section's print.** The print also reads colors, sizes and a part's restyling, and some of that can move with
nobody touching the section; each time would leave a copy in Earlier docs. So each block records what each row said (`style-guide-typed.ts`),
by layer, and only words count. The print is the fallback for a section an earlier version drew, which has no such record: one that
doesn't match is kept, "(kept)", once.

**The old rows are moved, not copied**, so Dev Mode links stay on them. The heading is the one layer copied: the original goes on to the
new section, as it did.

**A block that waits is asked twice.** Where rows with notes swap sections, an old block stays on its sheet until its note is written
(#6524). Review found that words typed on it in that time were deleted with it, so it is asked again right before it goes.

**Traps.** A row costs 15 more reads each way (161 to 191 on a redraw); `docs-shim.ts` counted Figma's own search as reads, which it no
longer does. Two tests in `test-style-guide-notes.ts` duplicated a row without its words, which Figma's Duplicate never does, and now copy them.
`EXECUTOR_REVISION` goes to 120 because `style-guide.ts` changed; no set draws differently.
