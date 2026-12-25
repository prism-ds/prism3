## (2026-12-25) — Remap keeps its matches in the file, and fills them in on the next frame (#5563)

**What changed.** A Remap run that changed something keeps its matches in the file, so a teammate gets them too. On the next frame a value that was matched before is filled in and marked "Saved", before Auto match is pressed. Before a scan, "In this file" says how many matches there are and lists the last three runs, with a way to History. Development builds only, as before.

**A match is kept with where it was made.** White can be a page's color on a light screen and text's opposite on a dark one, so the value alone is not enough. Each match keeps what the brand had for the value there. In a new place the value takes the role it has had if there has been only one; with two, it waits for somebody.

**Roles are kept by name, not by id.** A variable that is removed and applied again has a new id and the same name.

**The record is written inside the run,** so undoing the run takes its matches back too.
