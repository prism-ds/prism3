## (2027-01-01) — Three approved fixes that keep hand edits land as one, at one executor revision (#7099, #7096, #7062, #7117, #7139, #6979)

**What changed.** #7140, #7142 and #7146 land together at `EXECUTOR_REVISION` 140. Each had asked for a number of its own. Each keeps its own entry here; nothing is added beyond the three.

**Where they meet.** All three change what a variant's record holds or what an update writes on a layer. A record now has the layer settings of #7099 and the icon shapes of #7096 side by side, each compared only where both records have it. An icon Prism3 draws is drawn again only where no shape of it is a kept edit (#7139) and none holds a note (#7117).

**One line the merge alone had wrong.** A layer with both a changed setting and a changed icon shape was logged as differing in the setting alone.

**The new test** (`test-icon-edits-together.ts`) makes one edit each fix protects, in one file, and runs two updates over them.
