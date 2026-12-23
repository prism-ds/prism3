## (2026-12-23) — One file per decision, and docs/42's table is written from them (#6149)

**What changed.** Each row of `decisions-index.json` is a file in `packages/engine/schema/decisions/`, named by its issue and title. `docs/42-current-decisions.md`'s table is generated from them. `lint-decisions-index.ts --accept` adds a new decision's file and its table row in one step; `--write` writes the table again after a hand edit. All 138 rows read as before, but for one "colour" the US-English gate can now see, and are ordered by doc, then issue, so two new decisions seldom land on one line.

**Two things only the table knew** moved into the files. `summary` holds the words of 78 rows that say more than the heading's title. `tableSection` holds the § of 13 rows whose heading carries no number.

**The gate keeps its independence.** The files are still written by a person or by `--accept` and never read off the docs by the check. The two-way check between table and files stays, because it names the decision; an exact comparison was added after it.

**Checked on the seven past conflicts**, 2026-12-20 to 12-23: none of the seven has a decision file in conflict. Six tables merge as text too. The seventh recorded two decisions at the same spot; take either side and run `--write`.

**Trap: several decisions can share a doc, a date and an issue.** Matching the old table to the old index by order alone gave one open PR's new row to the wrong decision. The move script pairs them by the words they share.

**For an open branch.** `tools/open-branch-moves/6149.mjs` carries its decisions over (that directory's README). Tried on all nine open PRs that touched either file.
