# packages/engine/schema/decisions/

One file per decision, so two PRs that each record one edit no shared line (#6149). `lint-decisions-index.ts` reads these
beside `../decisions-index.json`, which holds the decisions recorded before.

To record a decision, write its `Decided (YYYY-MM-DD, #NNN): title` heading in the doc that owns it, then run
`npx tsx packages/engine/lint-decisions-index.ts --accept`. It adds the file here and the row in
`docs/42-current-decisions.md`. If two PRs meet in that table, keep both rows.
