# `tools/poc-scorecard/` — the code POC's scorecard (#3408)

```sh
npx tsx tools/poc-scorecard/scorecard.ts record --arm arm-1 [--only <id>,<id>]   # run the arm's measurements
npx tsx tools/poc-scorecard/scorecard.ts render [--out <file>]                   # write the card from the records
npx tsx tools/poc-scorecard/scorecard.ts --self-test                             # the card's rules, on planted records
```

- **Rows** (`measures.ts`) are the brief's KPIs, written by hand, so a KPI with no measurement still shows on the card.
- **Records** go to `records/<arm>/<id>.json`, uncommitted. Each holds the commands, the exit code, the summary line,
  the value parsed from it, the commit and whether the tree was dirty, the time, and the seconds the run took.
- **Cells.** A measured cell shows the value, the commit and the time. A row with no record reads "not measured", with
  the arm's reason where it gives one. A failed run reads FAIL, with its first failing line. A passing run whose summary
  matches none of the row's patterns reads "unparsed". None of the three ever reads 0.
- **A row's `detail`** (optional) is text from a passing run's output, shown after the value. The ejection rows
  (`tools/poc-ejection/`) use it for the other count, the steps, the time and the upstream channel. A FAIL cell
  shows only the FAIL line, cut at 600 characters.
- **KPI 1, developer + CLI** (`tools/poc-kpi1/`): the value is the wall-clock seconds, and the detail carries the
  commands, hand edits, fixes, errors and, from scratch, the install with owner decision K1. `kpi3-one-edit` reads the
  update run's second line, the readings that reached the edited tokens.
- **Units carry no number.** A count written into a row's unit would print on every card whatever the run measured,
  and `--self-test` fails on one. A record's `dirty` counts untracked files that aren't ignored.
- **API mismatches against Figma** (`api-mismatches.ts --manifest <custom-elements.json>`). For each def an arm ships
  as an element, it counts the Figma-exposed props the element lacks, one per prop per component. A def's
  Figma-exposed props are its own, plus each nesting's `exposes`. An element offers each attribute's field and each
  public field. Elements match defs by tag less the first segment, so any prefix works. `--self-test` plants a
  mismatch, and its count must show, never 0.
- **Arm 2.** It gets its rows in `ARMS` once its repo is readable, measured through the input contract in
  `apps/storybook/ARM-CONTRACT.md`.

`record` prints `recording <id> (i of n)…` as each row starts, naming the row's setup when it has one, since a row
can run for minutes before its result line (#4870; the self-test holds the line and its order). Arm 1's setup: run
`npm ci`, then the record step. The Storybook rows rebuild the Storybook first. The Figma geometry
row reads FAIL while any difference stands, and its line carries both counts, `N of M comparisons differ, in K
findings`: K counts each root cause once (`compare-figma-geometry.ts`, ROOT CAUSES).
