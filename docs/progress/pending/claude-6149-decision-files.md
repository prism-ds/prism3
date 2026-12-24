## (2026-12-24) — A new decision is a file of its own (#6149)

**What changed.** `lint-decisions-index.ts --accept` writes a new decision to its own file in `packages/engine/schema/decisions/`, and adds its row to `docs/42-current-decisions.md` after the last row of the same doc. Before, every decision was appended at the end of one array, and its table row was typed by hand, usually at the end too.

**The old rows stay, on purpose.** The first version moved all of `decisions-index.json` into files and generated the whole table in a new order. Every open PR that records a decision would have conflicted once. The gate reads the rows and the files together instead, so a PR that still appends a row passes as before. A decision in both places fails by name.

**The gate's checks are the same three.** Every indexed decision has its heading, every heading is indexed, and the table matches both ways. The file is written by `--accept` or by hand and never read off the docs by the check.

**What still conflicts.** Two decisions owned by one doc meet in the table: keep both rows. Two PRs that both append to the old array still meet there, and its first line says what to do.
