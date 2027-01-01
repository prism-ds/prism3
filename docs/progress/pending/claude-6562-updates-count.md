## (2027-01-01) — The Updates button counts Set up file (#6562)

**What changed.** `badgeParts` has a Set up file part, so the button's circle and name hold it while the Queue lists it. An agent's Set up file now has the panel read the file again, and the guide says what the number leaves out.

**What a diff cannot show.** The live recount can't answer this: it carries no word of setup. The file's own read does, but the first one at open is the ledger's alone (`partial`), which reports `setUp: false` without having looked, so counting it would have put a 1 on every set-up file for a moment. Of the other Queue rows `badgeParts` had no part for, kept sets and the two removals are off until chosen, so an update wouldn't change them.
