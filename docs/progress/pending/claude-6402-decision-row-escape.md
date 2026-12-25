## (2026-12-24) — A `|` in a decision's title no longer breaks its table row (#6402)

**What changed.** `lint-decisions-index.ts --accept` writes a `|` in a title as `\|` in `docs/42-current-decisions.md`'s table. The gate now fails by name on any row that does not have four cells, so a hand-typed one is caught too. Found in the review of #6393.

**Why the gate passed before.** It reads a row's date, doc and issue from the right-hand end, so an extra cell on the left changed nothing it compared. Only the drawn page was wrong.

**Left alone:** `docs/43` and `docs/47` name `decisions-index.json`. Both say where their own rows are, and those rows are still there.
