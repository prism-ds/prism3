## (2026-12-23) — A change note can say what a reader will see (#2875, Q479.4 B)

**What changed.** A change note may end with a `Reader summary:` block, one sentence per changed set or group of sets. The release notes, the About this library frame, "Last changed in" and the publish description show it where they said "builds differently". It is optional: `lint-component-surface.ts` names the moved sets with no line and prints a block to paste, and never fails for it. `lint-release-notes.ts` fails, under READER SUMMARY, when a folded line does not reach the release.

**Why the block is in the prose, not the front matter.** Four gates and the fold match the front matter exactly, and the release JSON keeps a note's prose but not its front matter. In the prose the line survives `--refresh`, which rebuilds a release from the notes in its own JSON after the files are deleted.

**A summary is its own item kind, `set-summary`.** The gate can then tell a dropped line from a set that never had one, and it shows beside a named change on the same set. Before, a set with a new property said nothing about also being redrawn.

**A line speaks for the whole version.** It replaces "builds differently" for everything that changed on a set, so this note's lines were checked against each listed set's plans at the 0.240.0 fold, and `changes/README.md` now says to do that.

**The bundle had no room.** The next release alone would leave the plugin's `main.js` 613 B under its ceiling, and the lines put it over. So the bundled index is now packed: each item's class, set name and shared sentence are written once, and the module unpacks to the same data. Main is 8,406 B smaller today, and 15,087 B smaller with the next release and its lines than `main` is without them.

**`--pending` now refuses a shallow clone.** The history boundary read as the last fold, so the page listed a few days of changes and not the whole version. The first draft here was judged on that page (35 items; the real one has 251).
