## (2026-11-29) — The legacy-dialect fixture is renamed `ref-legacy` (#4645 phase 3)

Phase 3 of the brand-id rename (`docs/superpowers/brand-id-rename-proposal.md` §5), under the owner's 2026-11-28
decisions (Q1 A role-based ids, Q3 A forward only, Q4 A the display name follows the id) and the phase-2 answers
(2026-11-29, all A). The legacy-dialect fixture is now `ref-legacy` and its redesign seed brief is
`ref-legacy-redesign`, display name "Ref Legacy Redesign". The fixture's file names follow: `theme-ref-legacy.ts`,
`ref-legacy-fixture.ts`, `schema/ref-legacy-measured.json`, `fixtures/figma/ref-legacy/`, the 40 `out/` paths,
`docs/02-ref-legacy-regression-pass.md`, and the regression gate, `ref-legacy-regression.ts`, with its report. The
gate's rename moves its line in `verify.ts`, `ci.yml`, `CONTRIBUTING.md` §3, the PR template and `CLAUDE.md`. The
only other edits in those files are the same mechanical id renames: three comments in `ci.yml` name the gate or the
fixture, and the lever-sweep line in `CONTRIBUTING.md` §3 and the PR template names the redesign brief. `CLAUDE.md`
changes by that one token only. The `nbds` root and `reference/` stay for phase 4.

**What shows it is a rename.** The regression report is byte-identical to main's apart from the one line naming the
script. Of the 40 renamed `out/` files, 35 are byte-identical, and the other 5 differ in 7 lines, each the id. The
contract's `corpus` label moved through `token-contract.ts --accept` at 16.1.0 with no raise. The client-id ratchet
fell through `--accept`: the fixture's id hits went from 735 to 2, and the full-name hits from 90 to 83.

**What stayed, and why.** The 2 id hits left are in `version.ts`'s contract-version history, which a PR does not
edit. The `nbds` root (12,304 hits) is phase 4. The full-name prose and the two-letter brand abbreviation, including the regression report's own
verdict line and the CI step name, are phase 5: renaming it now would break the byte-for-byte
report check this phase is held to.

**Trap for the next phase.** The client-id pattern only finds the id in its flagged positions, and a bulk rename by
that pattern alone misses live code. Here that was a fixture directory spelled without a trailing slash
(`figma/<id>` inside `resolve(...)`), contrast-accept labels built as `` `${brand} ${mode}: …` `` and looked up by
string, and unquoted object keys (`{ <id>: … }`, `ladders.<id>`) that tables read by `theme.id`. None of them is a
syntax error, and a table keyed by the old id can pass vacuously on `undefined`. Grep each brand-keyed table by hand
after the scripted pass.
