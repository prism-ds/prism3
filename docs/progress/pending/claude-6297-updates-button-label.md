## (2026-12-24) — The Updates button follows Set up file's checkbox (#6297)

**What changed.** In a file that isn't set up, the button at the foot of the Updates drawer said "Set up and update" whatever was ticked. It now says so only while **Set up file** is ticked, and "Update file" otherwise. No words are new.

**Why it was stale.** The label read whether the file is set up, not what the run would do. The run itself was right. It now reads the run's own steps, the list the button already uses to know whether it has anything to do.

**Left alone.** A file that is set up but lacks something Set up file owns still reads "Update file" with that row ticked, as it did.
