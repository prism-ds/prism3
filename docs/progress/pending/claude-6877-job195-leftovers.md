## (2026-12-29) — Three leftovers from JOB 195: the cover row, Textarea's direction line, the right-to-left header (#6877)

- **Cover row.** The plugin sent `stays`; `rowOf` in `write-adapter.ts` rebuilds a row field by field and had no line for it. The test now
  sends a `Required<DocsRow>`, so a field added to the type does not compile until it is in the test.
- **Textarea.** `markTyping` counted lines by the text box, and a box with reserved lines is several lines tall whatever it holds. It now
  counts what is drawn against the style's line height, and the line is one line tall. The stand-in's boxes now honor `minHeight`, which
  is why the old test passed on a sheet Figma drew no line on.
- **Header.** Nothing moved it. Its place is now noted on it (`headerAt`); an update moves a header that still reads so to where a new one
  would go over its block. One a person moved stays. A header drawn before this change has no note and stays too: move it once by hand.
- **Review fix.** The first version moved the header without looking, and `settleRtl` then read a person's layer under it as an overlap
  and moved their hand-placed set. It now stays where anything but a sheet is in the way. A copy of the header is left out.
- **Not run in Figma.** The ink bounds and the move are checked on stand-ins only.
