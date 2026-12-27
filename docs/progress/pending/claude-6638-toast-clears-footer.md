## (2026-12-27) — A toast clears an open dialog's pinned footer (#6638)

**What changed.** Two shared rules, `TOAST_CLEARS_FOOTER` and `TOAST_CLEARS_FOCUS` (`shared-rules.ts`), on the Toast and Dialog pages, and one line on each page that what the user must see or act on belongs in the dialog. Words only, DRAFT. Owner decision on #6638, 2026-12-27, A.

**Why / what a diff cannot show.** Prism3 ships no toast code, so the rules were built as a page from the words, with the default brand's token CSS, and tried in Chromium: a native modal `<dialog>` centered, full screen, as a bottom sheet and as a side sheet, at 375×667 and 1280×800, and once in a 400px tall window.
- **The toast can be reached beside a modal the way #6035 describes it.** In the dialog's own manual popover, the polite region, the message, Undo and Dismiss are all in the accessibility tree; F6, Tab, Enter, Escape and a press work, and the dialog stays open. The control, a region outside the dialog, was missing from the tree and dead. No screen reader was run.
- **Raising it moves the problem to the body.** The raised toast lies over the end of the body, and `scroll-padding-bottom` alone left the last field covered by 36px of its 44, because there was nothing left to scroll. So the body also gets that much padding, at its current height, or a short sheet would grow when a toast arrives.
- `anatomy.codeOnly` was left alone: it is in the plan digest, so an edit there marks built sets out of date with nothing drawn changed.
