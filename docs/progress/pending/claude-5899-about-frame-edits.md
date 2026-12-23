## (2026-12-23) — "About this library" is kept when a link, an annotation or any other hand edit is on it (#5899)

**What changed.** Every Update file run that saves a version redraws "About this library", and keeps an edited one beside it
as "About this library (edited)". It told an edited one by the style guide's `fingerprintOf`, which doesn't read links,
underline or strikethrough, letter case, spacing, alignment, rotation, dashes, clipping, annotations or prototype links. So
a frame with one of those was removed. The frame's record now reads them too, and the other fields a person can set (`ABOUT_FIELDS`).

**What a diff can't show.**

- **Frames already in files are covered too.** A record from before this holds nothing about those fields, so the first
  update after this one would still have removed the edit. But the code that draws the frame hasn't changed since the frame's
  first version (#2858, compared by hand), so what it left on each field is known. An older record is compared as it was
  taken, and then each field with what Prism3 draws (`AS_DRAWN`). That table is only for those records: a change to how the
  frame is drawn is held by the new form, which stores what Figma answered.
- **Why the table isn't used for new records as well.** A value in it that Figma answers differently for an untouched layer
  would leave a copy on every run. With the older records it can leave one, once.
- **The style guide's own fingerprint is unchanged.** Usage panels and style-guide tables read it, with prints stored in every
  file. A superseded table has the same gap when it is removed (#5961).
- **Locking the frame isn't an edit.** A designer locks a frame so it isn't moved, and a copy on every run would be the price.
  The new frame is locked instead.
- **What still isn't kept:** a prototype link on another frame that goes to this one, since the redraw makes a new frame, and
  Dev Mode's links to other tools, which only an extra request can read.
