## (2026-12-24) — Checks that name a missing brand, and three that passed on what they never read (#4545, #4546, #1072, #1070, #1067, #1413)

**What changed.** The two description gates hold every brand in `schema/payload-manifest.json` by name, where they counted at least three or five. `lint-size-override-coherence` reads "responsive off" from the brand's input, not from its missing files. `token-contract --check` names a brand that left the corpus; it used to report whichever token that brand had kept out. `lint-absolute-inset` loses a block that compared the gap with itself, and its last line says what it measures. `lint-advisory-expiry` refuses an injected date in CI. `lint-unclaimed-defaults` fails on a def it can't project, where it skipped it in silence. A Figma boolean on a part an overlay takes over is refused.

**What a diff cannot show.** The gap block built a coordinate from `gap + stroke`, then took the stroke off again, so it could never differ. The built ring is measured by `test-write-components.ts`, which failed by name when the August sweep reversed #801's sum. The manifest is the independent side because a person writes it: `out/` is what is being checked.

No shipped def uses a boolean on an overlay's part, so nothing redraws. All 76 defs project, so the sweep skips none.

**Held back.** #5103 asks `lint-emission-version` to cover `docs/public/reference/`. `regen.ts` records why it doesn't: those files carry no engine version. Of 66 commits that moved them since 2026-12-10, 26 carried no minor note. That's a policy for the owner, so it isn't in this change.
