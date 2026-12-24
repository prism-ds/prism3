## (2026-12-24) — Adding a test no longer edits a shared line (#6148)

**What changed.** A new suite, or a raised floor, goes in a file of its own: `suites/test-x.json` beside the app's `suites.json`, for the plugin and Studio. A new chrome section needs no line in `chrome-shards.mjs`: one the map does not list gets its lane from a hash of its id. The map stays for the sections balanced by hand.

**Old and new layouts work side by side, on purpose.** The first version moved every row of `suites.json` into files, which would have made every open PR with a row conflict once. The rows stay instead. A PR that still adds a row, or lists a section, merges as before. A suite with both a row and a file is one suite: the higher floor holds, so a PR that raises it in either place counts, and two different shards fail by name.

**Nothing drops out.** `run-suites.ts` still reads the directory in every shard, so a test with neither a row nor a file fails all four by name, and says which file to add. `test:chrome-shards` still reads what each lane ran, never the map: a hash that lands in no lane, or in two, fails by name.

**What still conflicts.** Two PRs that both use the old way can still meet, and each list says what to do there: in `chrome-shards.mjs` keep main's lines, in `suites.json` keep every row. Two PRs that raise the same suite's floor meet on one number in one file; the true count is a third number, so a person runs the suite.

**Trap: a floor is lowered in both places.** While `suites.json` has a row for the suite, lowering only its file changes nothing.
