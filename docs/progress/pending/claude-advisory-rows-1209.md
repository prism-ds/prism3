## (2026-12-09) — The dependency register names every glob and minimatch advisory npm audit lists (#5209)

**What was missing.** `npm audit --json` lists five advisories against `glob` 13.0.6 and `minimatch` 10.2.6, the two
packages the register's "Waiting on upstream" section holds. The register had a row for two of them. Its summary line
still matched, because `npm audit`'s "2 moderate" counts packages, not advisories, and `lint-advisory-expiry` reads the
rows that exist, so an advisory the register never recorded could not come due.

**The three new rows**, each triaged like its siblings, against what the repo actually calls:
- **GHSA-qxr8-q827-836c** (`ignore` patterns skip the brace-expansion limit) and **GHSA-c6wh-w8c3-cv3g** (an absolute
  `ignore` pattern skipped under a braced `root` or `cwd`), on `glob` 13.x through `@bundled-es-modules/glob` under
  `style-dictionary`.
  - **Not reached:** Style Dictionary's one call, `globSync` in `combineJSON`, passes no `ignore` option.
  - **The fix:** `glob` 14.0.6+, outside the `^13.0.6` that `@bundled-es-modules/glob` 13.0.6, its latest, declares.
    So it waits on upstream, with no override across a major.
- **GHSA-c859-jr93-m5j4** (`minimatch.escape()` output matches more or less than its input), on `minimatch` 10.x
  through `glob` 13.x.
  - **Not reached:** `glob` 13 only re-exports `escape()`, and Style Dictionary never calls it.
  - **The fix:** `minimatch` 11.0.8+, which arrives with `glob` 14.0.6 (`^11.0.5`), so it clears with the glob rows.

Each takes the siblings' review date, 2027-02-18, from owner decision A on #3505 (wait on upstream for glob and
minimatch). Whether that decision covers these three is put to the owner on the PR.

**Held by** `lint-advisory-expiry.ts`, which reads each row's date, and the `test.ts` #3505 arm, whose typed list of
advisories now names the three. A row deleted or worded so the gate can't read its date fails there by name. Neither
gate compares the register with what `npm audit` reports, so a new advisory on a known package could still go
unrecorded. That gate is filed under #5024 as #5218.

**Found and filed, not fixed here (#5217):** the two existing rows' ranges no longer match the advisory database. GHSA-3g3m's
fix is `glob` 13.0.7, inside `^13.0.6` (the row says 14.0.2+), and GHSA-g3hv's is `minimatch` 11.0.1 (the row says
11.0.8+). An in-range fix means the register's own review step says to take it in its own PR.
