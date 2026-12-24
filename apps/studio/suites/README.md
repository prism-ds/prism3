# apps/studio/suites/

One file per test suite, so two PRs that each add a test edit no shared line (#6148). `run-suites.ts` at the repo root reads
these beside `suites.json`.

- **A new suite, `test-x.ts`:** add `suites/test-x.json` holding `{ "floor": 50 }`. The floor is the count the suite prints.
- **A raised floor:** write it here in the suite's own file, even where `suites.json` has a row for it. The higher floor holds.
- **A lowered floor:** lower it in both places, and say why in the PR.
