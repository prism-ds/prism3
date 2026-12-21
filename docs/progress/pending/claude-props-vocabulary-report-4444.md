## (2026-12-21) — A props vocabulary report beside the component comparison (#4444)

**What changed.** `emit-analysis-reports.ts` writes a fifth report, `docs/public/reports/props-vocabulary.{md,json}`: every prop name with the components that declare it, their types, defaults and value sets, and two kinds of finding. "value sets" is one name over several value lists (order ignored); "synonyms" is a pair from an authored list where both names are in use. Both files joined `REPORT_ARTIFACTS`, so `regen --check` names a stale one by path, and the lint scans that read the list (`lint-us-english`, `lint-voice`) reach the new prose without an edit. The `prism3-build-component` skill points at the page in one sentence under §6.

**Why it does not reuse `comparison().propVocabulary` directly.** That table carries no `type`, and adding one would move `component-comparison.json` for a reason that report does not need. `propsVocabulary` repeats its per-name reading and adds the type. The comparison's own "prop default" finding is untouched.

**The synonym list is authored, not derived** (docs/34): a list read off the defs could not disagree with them. A pair is silent unless both names are declared somewhere. It starts at thirteen pairs and is the part most worth the owner's eye.

**The self-test.** `test.ts` drives the real `propsVocabulary` with fixture defs: `tone` over two value lists, `label` and `text` in two components, a second value list in another order that must not count, and a pair with one name unused that must stay silent. The expected findings are typed in the test, not read back from the builder.

**Not done here.** #4445 (the next report) edits the same `REPORT_ARTIFACTS` list and is a separate PR after this one. No engine change note: no `out/` page and no token moves, and `lint-emission-version` stays green.

**Wording for the owner (DRAFT, pre-approved).** The report's title, intro and note strings; the skill sentence: "Before a def names a prop, read `docs/public/reports/props-vocabulary.md`: it lists every prop name in use with its types and value sets, so a new prop reuses a name and a value list that already exist."
