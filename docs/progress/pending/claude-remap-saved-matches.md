## (2026-12-25) — Remap keeps its matches in the file, and fills them in on the next frame (#5563)

**What changed.** A Remap run that changed something keeps its matches in the file, so a teammate gets them too. On the next frame a value that was matched before is filled in and marked "Saved", before Auto match is pressed. Before a scan, "In this file" says how many matches there are and lists the last three runs, with a way to History. Development builds only, as before.

**A match is kept with where it was made.** White can be a page's color on a light screen and text's opposite on a dark one, so the value alone is not enough. Each match keeps what the brand had for the value there. In a new place the value takes the role it has had if there has been only one; with two, it waits for somebody.

**A match is filled in only where it means the same.** The review found white, matched to a page color on a light frame, filled in on a dark one, where that role is nearly black. So a match also keeps what its role was when somebody agreed to it. Where the role is anything else now, on a dark screen, under another brand or after an edit, the row waits, and Auto match gives it the role that has the value. The green tick shows only for the same value.

**Roles are kept by name, not by id.** A variable that is removed and applied again has a new id and the same name.

**The record is written inside the run,** so undoing the run takes its matches back too.
