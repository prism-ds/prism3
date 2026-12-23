## (2026-12-23) — Adding a test no longer edits a shared line (#6148)

**What changed.** A plugin suite is a file of its own, `apps/plugin/suites/test-x.json`, holding its floor and shard. `suites.json` keeps the shard count and `elsewhere`. A chrome section no longer needs a line in `chrome-shards.mjs`: one the map does not list gets its lane from a hash of its id. The map stays for the sections balanced by hand.

**Nothing drops out.** `run-suites.ts` still reads the directory in every shard, so a test with no record fails all four by name. `test:chrome-shards` still reads what each lane ran, never the map: a hash that lands in no lane, or in two, fails by name.

**Balance.** Measured on `main`'s run of 2026-12-23: the lanes held 491 to 667 s. If the 36 newest sections had been placed by the hash and not by hand, they would have held 481 to 729 s. A new section is about 9 s at the median. Rebalance by listing sections in the map, in a PR that does only that.

**What still conflicts, and why it should.** Two PRs that raise the same suite's floor still meet, now on one number in one file. All three `suites.json` conflicts from 2026-12-20 to 12-23 were of that kind. The true count is a third number, so a person runs the suite and writes it.

**Not moved: `apps/studio/suites.json`.** The runner reads a `suites/` directory beside any app's table, so Studio can move the same way.

**For an open branch.** `tools/open-branch-moves/6148.mjs` carries its rows over (that directory's README). Tried on all 29 open PRs that touched either file.
