## (2026-12-24) — Remap applies its matches, and says what changed (#5563)

**What changed.** Apply puts the matched values onto the brand's variables and styles, with a named version saved first. While it runs the page says how far it is, with Stop. The result says how many layers changed, how many were left, and which did not change and why; the same layers are then scanned again. The run is one row in History. Development builds only, as before.

**Each layer is read again just before it is written, with the scan's own reader.** A designer can edit between the scan and Apply. A value that has moved on, or a layer now locked, hidden or inside an instance, is left and counted. All of a layer's values are checked before the first is written, because one write can change how the next reads: a text style joins two runs into one.

**Nothing waits between that reading and the write.** The first version read the layer, then waited for a font or a variable, and wrote over an edit made meanwhile. Every role and font is now there first.

**A layer that holds something the style would remove is left alone.** A text style also sets case, underline and paragraph spacing, and an effect style replaces hidden effects too, none of which the scan reads. The result says what each such layer holds.

**One layer's colors are written together.** Setting a paint over a style lets the whole style go. Written one at a time, the second color would no longer be found on the style it was scanned on. A style with several colors is let go only when every one has a match.

**The Updates button stays quiet** (question R5). It counts any running write, so it had to be told to leave Remap out. The toast that says a run has ended (#5866) does say Remap's, but only away from its page; the narrow panel that shows a run from other pages comes next.

**From #6314's review.** A value with nothing close is one row, where it used to split by a nearest role nobody chose. A split row always says which layers it is.

**Not checked in Figma:** that a long run, which pauses, is still one undo step.
