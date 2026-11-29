## (2026-11-29) — The standard-dialect fixture is renamed `ref-standard` (#4645 phase 2)

Phase 2 of the brand-id rename (`docs/superpowers/brand-id-rename-proposal.md` §5), under the owner's 2026-11-28
decisions (Q1 A role-based ids, Q3 A forward only, Q4 A the display name follows the id, Q5 A keep the palettes and
fonts). The phase-2 brand's brief moves to `examples/ref-standard.design.md` with the display name "Ref Standard".
The id is not written anywhere: `idFromName` slugs it from the name, so the 41 `out/` paths, the `regen.ts` `cli`
step's output and the payload manifest's `brands` all follow from the one `name:` line. The contract's `corpus`
label moved through `token-contract.ts --accept` at 16.1.0, with no raise, because `guaranteed` sits below the root.

**What stayed, and why.** The `wds` root stays: the proposal does not rename it, and it is a token-name prefix, so it
is an owner question on the PR. The typeface's family name keeps its old spelling under Q5 A, and it carries the old
id as a substring. That is most of what remains in the ratchet: `client-id` hits for the old id fell from 639 to
288, and the full-name hits from 48 to 1. Everything left is the font family, the brief's source URL, or a cached
GitHub issue title in `tools/forward-claim-check/issue-states.json`, which mirrors a title that history keeps
(Q3 A).

**Trap for the next phase.** A bulk text rename of an id into a hyphenated one breaks code silently in three
shapes, and only one of them is a syntax error: an unquoted object key (`{ id: … }`), a bare variable, and property
access (`ladders.id` becomes `ladders.ref - standard`, valid JavaScript that throws `ReferenceError` at run time).
`test.ts` threw on the last one after 897 passes. Grep for `[\w)\]]\.<new-id>` before running anything. And the
old brief name had an apostrophe, which was the only fixture exercising the slug's apostrophe drop, so `test.ts`
now asserts it directly, straight and curly.
