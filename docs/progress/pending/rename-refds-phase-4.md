## (2026-11-29) — The legacy fixture's token root is `refds`, and its reference tree is `reference/ref-legacy/` (#4645 phase 4)

Phase 4 of the brand-id rename (`docs/superpowers/brand-id-rename-proposal.md` §5), under the owner's 2026-11-28
decisions (Q1 A: the new root is `refds`; Q2 A: all the way) and the phase-3 answers (2026-11-29, all A). The
`ref-legacy` theme's `root` and `namespace` are now `refds` and `refds.core.palette`, and so is the redesign brief's
`root`. The reference brand's hand-built tokens move to `reference/ref-legacy/`, and both of its trees re-root: the
raw-figma slash paths (`refds/…`) and the DTCG keys and brace aliases (`{refds.…}`). Prism2's DTCG files, whose one
wrapper key was the same root, re-root with them, so CLAUDE.md's prefix rule now reads `refds.pds.`. CLAUDE.md's
"Working in `reference/`" section takes the new directory name and root, and drops its instruction to quote the old
directory, whose name held a space. The two hosted example briefs (`aurora`, `harbor`) no longer compare their root to
the legacy one.

**What shows it is a rename.** Every `variableId` is kept: per tree, the token, alias and variable counts are
unchanged, every DTCG alias resolves, every raw-figma alias matches a `VariableID` and its name, and a fingerprint of
the `variableId` → path pairs taken below the root is identical before and after. `regen.ts` rewrote 35 files, and
each is byte-identical to its old content with the root substituted. The regression report and the gate's stdout are
byte-identical to main's. `token-contract.ts --check` reports the same 728 guaranteed names, unchanged at 16.1.0;
only the `corpus` label moved, through `--accept`. The client-id ratchet fell through `--accept`: root hits 12,304 to
207, full-name hits 83 to 44 (the 28 reference paths among them).

**One gate needed a record, not a rename.** Re-rooting renames all 797 Figma variables the fixture owns, and
`lint-materialization-renames` failed until a rule accounted for them. `brand-roots-1283` already records a root
move, so the old root joins its `RETIRED_ROOT_PREFIXES`: a file materialized before the move renames in place on the
next run instead of being orphaned.

**What stayed, and why.** The 207 root hits left are TokenPress's own sample tokens, tests and docs (205, a guest,
held for the owner in the PR), one history comment in `version.ts`, and that register entry. The full-name prose, including two comments that
cite the old directory as this repo's path with a space, is phase 5.
