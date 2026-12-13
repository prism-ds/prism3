## (2026-12-13) — test-paste-code-syntax no longer pins the emission's variable counts (#5181)

`apps/plugin/test-paste-code-syntax.ts` typed the house brand's totals: the variables, the ones with a WEB code
syntax, the ones without, the twins, and the count the payloads report. Every PR that added a token raised them, and
two such PRs would have raised the same line to the same wrong number, which git merges cleanly (#4260's shape,
#4517's subject). A test change, so its own PR.

### The change

- **The rule replaces the totals.** Every variable that is not a brand twin and not in the four unnamed families holds
  `var(--<its name with / as ->)`, and the four families (grid 3, font cut names 12, fluid sizes 11, springs 4) hold none.
  The rule and the family counts are typed in the test. The families change only when a person changes one.
- **Totals come from the plugin.** The variable count, the stamped count and the reported-written counts are read from
  the Apply Theme file of the same brand, which is a second executor, not the paste path. The reported count is also
  compared with the stamps the host holds after the paste, so a payload cannot vouch for itself (`docs/34`).
- **The refused-write arm** expects the reference minus one, and the file's own stamp count, not 816.
- **The synthetic-brand arm** expects the reference's variable count and stamped count, so its hand renames are still
  shown to change neither.

### Mutations, each failing by name

The subject is `stampCS` in `materialise-to-figma.ts`. Each was committed over, run, and reset away.

- Stamp never written: 15 of 20 fail, the first arm's two "paste path leaves ..." and "holds its own name" lines among them.
- Stamp written with a wrong name: the "holds its own name" line, the agreement arm for each of the five brands.
- Count overreported (2 per write): the "REPORT as many ... as the file holds" line, the refused-write line and the synthetic line.
- The `space` family skipped: 8 fail, naming `pds3/space/0` and the first arm's total, reported and rule lines.

No engine behavior changes, and no shipped string: no change note.
