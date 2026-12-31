## (2026-12-31) — A style guide section whose only addition is a Dev Mode link is kept (#6542)

**What changed.** A link added in Dev Mode on a style guide section, or on any layer in it, now makes the section read as edited, as a note does. A run that no longer draws it keeps it, Clean up doesn't offer it, and
the removal leaves it even if the link came after the list was read. A table of the earlier look with one goes to Earlier docs. The sheet around the sections, its header and the card before them are kept for one too.

**Why / what a diff cannot show.**
- **The links need a call of their own,** `getDevResourcesAsync`, which no layer's own fields show. It is asked last, once a page, and only when a section would otherwise read as untouched, since Clean up's list is read whenever Docs opens.
- **Can't be read means kept.** A section is removed only once its page's links were read, within the same 10 seconds a redraw allows. The run then says the section was left in place as edited, which may not be so. New
  words for that would be the owner's.
- **One list goes the other way on purpose.** Docs' list of what somebody changed removes nothing, so where the links can't be read it doesn't call every section changed.
- **A link a component gives its instances doesn't count.** Figma marks it with `inheritedNodeId`.
- **The sheet and the card weren't in the issue.** They go with their last section, so a link on one was lost the same way.
- **`EXECUTOR_REVISION` 131,** because `style-guide.ts` changed. No set draws differently, so its reach is empty. #6982, #6984 and #7014 also take 131: whichever merges later takes the next number.
- **Not measured in Figma.**
