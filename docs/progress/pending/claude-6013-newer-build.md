## (2026-12-23) — An older Prism3 doesn't write to a file a newer one wrote (#6013)

**What changed.** Theme, each component set and the Docs settings now say which build wrote them. A build that finds a newer name in the file writes nothing to it and says why. It lists nothing as due, and the file still opens and reads. Before, an older build told a designer to update a newer file, then put its older values back.

**What a diff cannot show.**

- **The first piece of the "refuse a newer format" rule** in Review 1 on #5976. `build-stamp.ts` holds one key with a stamp per record. Another record joins by naming itself where it is written. None of the others moved here.
- **The order is the source commit's time.** The engine version was the same in the two builds that showed the bug. The time a build ran says nothing, because an old checkout rebuilt today is still old. Commits that touch only tests or change notes don't count, so they lock nobody out.
- **One newer record holds the whole file.** Theme, sets, style guides and Clean up read each other, and an older Clean up would remove what a newer build added. An agent's layer edits still run: Prism3 draws nothing in them.
- **The theme is stamped before its first write,** so a newer run that stops halfway is protected too. A set is stamped when it is recorded, after its update.
- **Only builds from this one on can refuse.** Builds already out still write, and a file they wrote last keeps its newer stamp. That is the safe side: the next refusal is right, since part of the file is newer.
- **A check wrote.** An update check settles whether usage panels are added, and saves the answer. In a newer file that save put the older build's name on Docs and took the lock off. The check no longer saves there, and no write lowers a newer stamp.
- **A shallow clone has no source time** when its history is cut at the last source commit: git says that commit touched every file. It stamps nothing and refuses nothing, rather than disagree with a full clone of the same commit.
- **Rolling back changed.** The previous release's zip would now refuse the files the bad release touched. `PRISM3_ROLLBACK=1` rebuilds the old commit as the newest build (`apps/plugin/README.md`, "Rollback").
- **A Docs save writes back the fields it doesn't know.** The refusal covers stamped files. This covers the rest.
- **An agent's update check is refused too,** though it writes nothing. It would list the older drawing as the update to make, which is the first half of the bug.

No executor file moved, so there is no `EXECUTOR_REVISION` bump. Not tried in real Figma.
