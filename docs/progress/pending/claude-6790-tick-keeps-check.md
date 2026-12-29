## (2026-12-29) — A tick in Updates reads no set again unless something moved (#6790)

**What changed.** A check in Updates keeps what it read of each set, and the next check uses it while nothing has moved. On the template a tick's check goes from 2,067,277 host calls to 242,033. A tick also stops the check it replaces, so two no longer read the file side by side.

**The cause.** Only the hand-edit pass at open kept its reads (#3313), and a check never did. Once anything dropped them, every tick read every set from the start for as long as the plugin was open.

**Only reads are kept, never an answer.** Each check still works out every set's line and the hash. A read holds nothing of the brand it is laid against, so a Theme tick reuses it too.

**What drops a read** is one list, in `member-views.ts`. It is wider than #3313's: any change Figma reports, wherever it is, where a frame outside every component used to keep them. The one exception is data a plugin leaves on the document itself, which the agent link and the queue write. The saved brand joined the variables' print, and the print is taken after each set as well, so a value changed and put back mid-check leaves nothing read between. A change Figma sends late, after a check used a read, starts that check over.

**Update file never rests on a kept read,** and that alone wasn't enough. The apply reads each set itself and leaves one whose hash isn't the check's, but the hash left out redrawn artwork and the ink and words set inside a nested part. An Overwrite chosen for one such edit was then spent on a second, made since (#6907, on `main` too with no tick). The hash now holds every hand edit the check counts. Found in review.

**Not every edit is known to be reported.** Figma's list of reported properties has no variable bindings and no main component, and a read holds both. A check can then show an old count. The hash is what protects the edit.

**For whoever re-verifies.** The suite counts `layoutGrow` on a set's first variant. Its record, its opacity and its place are read by other parts of a check too, so they count more than reads.

**Stand-ins that swallowed the report.** `test-update-kept-main.ts` and `test-rtl-main.ts` edit a layer between two checks with a host that never says so, which Figma does. They, and `merged-edits-world.ts`, now send it.
