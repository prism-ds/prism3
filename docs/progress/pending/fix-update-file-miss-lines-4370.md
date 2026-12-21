## (2026-12-21) — Update file's verdict states its misses in one line; the raw lines go to the dev log (#4370)

**What changed.** Update file's verdict listed up to three raw engine lines per set (a part path, `->`, a status such as `DISCARDED`) on screen, and from there into Activity. It now says one line per set, the build's own (`missesLine`, #4364): "‹set›: ⚠ N bindings Prism3 couldn't make." The raw lines go to the console (all of them) and the run log (`activityLog.annotate('update', …)`, the first 20 per set), as the build's do. The "N parts" noun is gone with the raw list: one shared helper and one noun, bindings, on both paths.

**Where.** `applyVerdict` in `update-apply.ts` (one line); `otherMisses` there gives `main.ts` the raw lines for the log after the verdict posts, in the build's order.

**Not changed.** The "variants not finished" line (#2477) names members, not engine lines, and stays. The executor is untouched (`lint-executor-revision` and `lint-executor-reach` clean).

**Strings.** No new wording: the line is `missesLine`'s, approved on #4364. The only change is the `‹set›: ` prefix the verdict's other lines carry.
