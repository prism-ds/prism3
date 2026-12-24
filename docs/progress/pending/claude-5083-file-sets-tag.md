## (2026-12-24) — The Updates drawer shows the answer it asked for (#5083)

**What changed.** The panel numbers each read of the file's sets it asks for (`file-sets-request`'s `seq`), the plugin puts the number on the answer, and the panel takes only the answer to the last one asked.

**Why.** After a run that skipped a due Theme, two reads are out: the run's, against the brand in the file, and the Queue's, against the brand in the panel. The drawer passed over whichever landed first and took it for the run's. Had they landed the other way round, the Queue would have listed sets measured against the wrong brand, and nothing said so. Not seen in Figma: the run's read is asked first and is usually the quicker.

**The rule moved out of the drawer.** Its "skip one answer" flag is gone from all three places it was set or read. The panel drops an overtaken answer before anything reads it, so the button's count, Docs and Components can't take one either. `file-due` already worked by number.

**An answer with no number still counts.** Those are the plugin's own reads after a file opens, which keep their own rule (#3110). The panel suites' planted answers carry none either.
