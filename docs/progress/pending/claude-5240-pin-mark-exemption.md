## (2026-12-09) — Studio smoke: the #5197 non-text mark exemption is pinned to the mark it names (#5240)

`test-smoke.mjs` holds the ratio badge's ✓ to 3:1 instead of 4.5:1 (#5197, option C). The node it excuses was decided
by `nonTextMarkOf` alone, and nothing checked the matcher or the rows. The post-merge review of #5213 showed the cost.
Its mutation C dropped the text half of the match and planted a `•` in the ✓'s class at 3.99:1. The smoke still read
ALL PASS, and the mark summary counted the `•` as the ✓.

### What changed

- **Per state, the excused nodes are the rows.** Every node `nonTextMarkOf` excuses must equal a `NON_TEXT_MARKS` row
  on class and text, compared inline and not through `nonTextMarkOf`, and must be chrome. If not, the check fails by
  name and lists the stray nodes. The comparison is a second copy of the predicate on purpose: shared with the
  matcher, it would widen with it (docs/34).
- **Once, each row's shape.** The checks: a floor of 3:1 or more; one grapheme that is no letter, digit or space as
  its text, so a word can't be listed; a plain `tag.class` selector; one row per node; an issue and a decision. The
  header's "only a glyph is ever listed" and "nothing lower" are now checked.
- **The rows and the matcher are pinned outside the smoke.** Review found that both checks above read the rows, so a
  well-formed new row was its own authority. A `•` planted in the ✓'s class, with a row copying the ✓'s decision,
  read ALL PASS. `apps/studio/non-text-marks.pinned.json` now lists the marks the owner decided and the matcher's exact
  line. The smoke only reads it and fails unless its rows and its matcher equal it. A new mark edits both files in one
  diff, and needs its own owner decision first. Pinning the matcher's line also catches a broader match that excuses
  nothing yet, such as one on text alone.

### Mutations

Each mutation came after a `wip:` commit, was reset after, and failed by name:
- review mutation C: the class-only matcher, with the `•` in both badge builders;
- a row's `min` set to 2;
- a row's text set to a word;
- review W1b: the `•` planted, plus a well-formed row for it;
- review W2: the matcher on text alone.

No engine source or emitted artifact moves, so no engine bump is owed and the PR carries no change note.
