## (2026-12-23) — Stop is heard early, Clean up says when it failed, and a refused step is a warning (#6014, #6015, #6016)

**Stop (#6014).** The main thread cleared a Stop after its first reads, so one pressed in that gap was lost. It now clears the flag before the first wait. It also reads the flag once more after the version is saved, which Figma can take a while to do: one pressed then was heard only after the first set, or never when the only work was labels. And once more after pages, sets, tables and headers are put in place, before the first set: the loop read it from the second set on. Something was written by then, so the verdict says "stopped before the first set", never "nothing was written". In the panel, Stop during the second check of the sets ends the run there; it used to be read only once the update was out.

**Clean up (#6015).** A removal that threw answered with zero counts, which the panel took as "nothing left". The answer now says when its counts are no reading (`uncounted`) and how many it couldn't remove (`failed`). The tab keeps the rows and says why. A removal refused behind another write ends with the reason, whatever holds the file. An agent's `panels-clean` has no row of its own in the panel, so the old rule waited for a verdict that never came. Remove is off while anything else writes. A refused "Turn off updates" is answered too, so the Queue stops reading.

**Refused parts (#6016).** Build's canvas labels, the cover, About this library, and the version Set up file saves before it moves sets each end as `⚠` with their cause. The run goes on. Style guides whose read of the file fails are not among them: the run stops there and says it failed (#6065).

**Why the ledger carries `undrawn`.** A build records its set before the labels are drawn, and nothing in the due read looks at labels, so the set read as current for good. The flag makes it due (`labels`) until a write draws them. An update whose labels are refused marks it too: it warned already (#4954) but recorded the set as current.

**The run's line.** It named a warned step by what the step is for: "Cover page drawn" over an empty page. Setup and cover now use their own headline when warned.

**Trap for tests.** The panel's `refused` resets Clean up's slots before the rule that leaves a pending slot to the running operation's own verdict.
