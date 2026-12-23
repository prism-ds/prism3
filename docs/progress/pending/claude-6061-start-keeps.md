## (2026-12-23) — Start keeps a pasted design.md, a review's choices and the reader's place (#6061)

**What changed.** Start draws its whole page again on every change. The pasted brief, its error and the typed color now live outside the drawing, so they are still there after the replace question, Cancel or a look at Export. A choice in a file review keeps focus and the open sections. Start over asks once a choice has been made, and so does leaving the page on the web. A typed color that isn't one says why. A scan that lacks a part the review draws, or holds a malformed row, is refused in plain words instead of leaving Start blank.

**Why / what a diff cannot show.** The review's two text fields committed on `change`, which fires before Tab moves focus, so the redraw took the Tab target away. They now use the kit's `onCommitted`. An opened scan shares the upload's `readGen`, so a slow read can't replace a newer one. The question reuses Start's own card, focus rule included.

**From review.** Leaving the page asks for a pasted brief too, not only a review's choices (`startHoldsWork`). Typing redraws nothing, so the box tells the prompt itself. A color that isn't one is kept with its reason through later choices, and a `coverage` with no counts is refused by name.

**From the second review.** The replace question holds the choice as it was asked, so text typed in the box while it was open was dropped and the older text loaded. Typing in the field a question is about now withdraws it.

**Not covered.** The plugin panel can be closed with no prompt, because Figma gives it none. Q5976.4.5 asks what to do about that.
