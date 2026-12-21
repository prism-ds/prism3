## (2026-12-21) — The sidecar's generic fallback is gated at zero (#689, PR-B of #5034)

`describe()` in `ai-metadata.ts` ends in a generic branch ("Use as the <group> <variant> role.") that tells an agent nothing the key name does not. It fires zero times today, and nothing asserted that it stayed that way: a role added without a branch would have shipped that sentence silently.

`test.ts` now builds every example brand's sidecar and fails if any color role carries the fallback's text. Two companion arms keep the check from collapsing into its subject (docs/34): the expected corpus of roles is **typed in the test** (read once from the committed `out/*.ai.json`, not from `ai-metadata.ts`), so a new role fails "not in the corpus" until someone types it in after reading its prose; and every typed role must be built by some brand, so the corpus cannot rot.

- **Scope is the dead-fallback half only** (owner decision pending on Q-D, so the depth bar and the `paired_with` rule are not built). The fallback itself is unchanged: making it throw would also break the MCP's on-demand sidecar for a brand input the corpus does not cover, which is not a tiny change.
- **Mutation:** renaming the `scrim` branch's guard (`group === 'scrim'` to `'scrim-x'`) fails "#689 no color role of any example brand falls to the generic fallback", naming `scrim.default` in every brand.
- **No behavior change.** No contract name, tool signature or `EXECUTOR_REVISION` moves, so there is no change note.
- **Trap:** the slider halo roles (`interactive.neutral.indicator.halo.*`) exist for `neutral` only; the corpus types them separately.
