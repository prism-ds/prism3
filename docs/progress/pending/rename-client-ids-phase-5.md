## (2026-11-29) — The client-id gate is absolute and its baseline is gone (#4645 phase 5)

Phase 5 of the brand-id rename (`docs/superpowers/brand-id-rename-proposal.md` §5, "close the ratchet"), under the
owner's answers on #4645 (all A), #4686 (Q-P2.1 to Q-P2.5), #4697 (Q-P3.1 to Q-P3.4) and #4702 (Q-P4.1 to Q-P4.5).
Phases 2 to 4 renamed the fixture ids, files and roots. This one sweeps the prose and identifiers they left, empties
the ratchet and deletes `schema/client-id-baseline.json`. In this entry `<ABBR>` is the legacy fixture's two-letter
abbreviation.

### What changed

- **`lint-client-ids.ts` has no baseline and no `--accept`.** Every hit outside the allowlist fails as `HIT`, by rule
  and `path:line`. `--accept` now exits 2 with a message saying the ratchet is closed. What may keep a name is narrow
  and written in the gate:
  - **Rule-scoped paths.** `apps/tokenpress/**` keeps the retired root as its own sample namespace, and only that
    rule (Q-P4.3, held for the owner). Every other rule is still read there.
  - **Line exemptions.** Four contract-history lines in `version.ts` (Q-P3.3 A) and two lines of the materialization
    register (Q-P4.1 A, Q-R1 A). Each must match exactly one line that still carries a hit of its rule, or it
    fails as STALE.
  - **One allowed term.** The `ref-standard` typeface family and its display name (Q-P2.2 A). The same id outside
    the term is still a hit.
  - **Base64 `data:` URIs** are blanked before the scan, length kept. They were the four false hits from #4702.
  - **One more history path:** the cached GitHub titles in `tools/forward-claim-check/issue-states.json`
    (Q-P2.4 A).
- **The two-letter id is matched in more positions** (Q-P3.1 A, Q-P3.4 A): the abbreviation in capitals as a word
  of its own (`<ABBR> regression`, `<ABBR>_ROOT`), and prefixes joined by a capital, an underscore or a hyphen. Also
  a suffix, a brace list and a possessive. A bare lower-case word is still not matched, because it is an ordinary
  local name. Each new position has a self-check sample.
- **The sweep.** The abbreviation became "Ref Legacy" in prose, `REF_LEGACY_*` and `refLegacy*` in identifiers, and
  `ref-legacy-*` in derived labels and ids. That covers the synthetic master brand, the style-guide fixture's
  variable ids and the snapshot's `$schema`. The full name became "Ref Legacy" in the 44 lines that still carried it.
  The three comments that cited the old spaced directory now give the reason without it (Q-P4.5 A). The
  `ref-standard` brief drops its source domain (Q-P2.3 A). Both briefs generalize their identifying prose: the marks,
  the competitors, the sub-brand and the program names (Q-P2.5 A, Q-P3.2 A). Palettes, typefaces, levers and layout
  guidance are untouched. A bare lower-case id in prose and test labels became `ref-legacy` where it named the
  brand. Locals and object keys spelled that way are left as they are.
- **The CI step** of the regression gate is `Ref Legacy regression` (`ci.yml`, `verify.ts`'s `ciStep`). The gate's own
  step is `No client name or fixture id outside the allowlist (#4645)`. The report's wording follows. Its numbers are
  identical: `diff` against main's report and stdout with only the wording substituted is empty.

### For whoever re-verifies

- `out/**` did not move: `regen --check` reports 300 in sync before and after. `token-contract --check` is unchanged
  at 16.1.0.
- The sweep was scripted per pattern, then read by hand. A local or a constant spelled with the bare id in capitals
  became `REF_LEGACY`, after a check that the name was free in its scope.
