## (2026-12-24) — Clean up's style check reads every committed brand (#4036)

**What changed.** `test-prune` checks that Clean up recognizes every style description the engine has committed. It read a typed list of four brands, and `prism3`, Prism3's own, wasn't one of them. It now reads the folders in `out/figma/`, and names any brand it didn't sweep.

**What it found.** Nothing: every `prism3` style was already recognized. Test only.

**Why the brands are typed as well.** Read from the folder alone, the list couldn't notice a brand that disappeared. The arm's count (over 150 rows) couldn't either, and passed without `prism3`.
