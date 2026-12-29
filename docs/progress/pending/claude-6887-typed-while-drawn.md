## (2026-12-29) — Words typed on an example, or while a usage sheet is drawn, are kept (#6886, #6887)

**What changed.** Words typed on an example of a usage or specs sheet count as an edit, so the sheet is kept (owner decision 2026-12-29). A usage sheet is read again at the moment it is removed, so an edit made while its new one is drawn keeps it. And a new sheet somebody works on while it is drawn gets no print, so the next draw keeps that one too.

**Why / what a diff cannot show.** An example was left out of the print because an update changes what it shows with nobody touching the sheet (#2927). Its words can be told apart now: each is read beside its component, and no build writes one there. So no new print form was needed, and it holds for a sheet of any age. What it shows otherwise, its variant and what is switched on, is still the set's.

**No copies piling up.** Two things could make an untouched sheet read as somebody's. An example whose component Figma won't give any more: each sheet records a mark of its examples' words, and one that still says them is as drawn. And a draw that takes its own change for a person's: every component's new sheets are drawn and read in `test-usage-place.ts`, and none does. Figma itself moves a value too: it writes the color a variable resolves to over a bound paint, whenever it likes (#2379). So a bound value is read as its variable, and a test replays that repaint through four draws, since the stand-in doesn't.

**The trap.** The new sheet's print is taken at the end, after many waits, so it can't tell the draw's words from a person's. `draw-watch.ts` notes what each piece says in the same step that writes it, and prints each piece when it is finished. A change to a layer's look made inside the short wait while that same row's links or code are styled is still taken for the draw's. Its words aren't.

**A draw that stops partway** takes back what it made, unless somebody had already changed the new sheet: then that stays, named "(edited)", and the run says so on a line of its own, beside Figma's reason (DRAFT wording).
