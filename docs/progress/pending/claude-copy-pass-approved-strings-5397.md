## (2026-12-18) — Copy: the owner's four approved strings land (#4841, #4853, #4855, #4522)

**What changed.** Four strings the owner approved on 2026-12-17 land word for word, in one copy PR.
- **#4841, the Components page intro.** Web: "Every component set, by family." Plugin: "Every component set, by family. Tick a set or a family to add it to this file; sets it needs come with it. Update file adds them." Both drop "the engine defines" and the count, so `GROUPS_COPY.intro` and `introPlugin` in `state/component-groups.ts` are plain strings now, not functions of the set count. The page draws these (not `PAGE.intro`); `test-chrome.mjs` pins both and moves with them.
- **#4853, the Interactive preview description.** `DESC_HEAD` reads "Each interactive set in four treatments, with rest, hover and pressed side by side." The sentence about Disabled is dropped; the appended sentence stays.
- **#4855, the disabled-contrast tip.** Studio's switch carries "Full contrast keeps disabled text at 4.5:1. Off, it dims to the contrast you set, at least 3:1." through the lever block's own `desc`, on the web host only (`PRISM3_HOST`). The manifest tip in `levers.ts` is untouched, and the plugin UI still draws it, so the plugin keeps Full and Reduced. Search still reads the full description.
- **#4522, the inverse badge tooltip.** "Shown with the path".

**Decisions inside the lane.** The tip is Studio-only on purpose: changing the manifest would have renamed the plugin's lever words, which the owner ruled out. A chrome arm pins the Studio tip on the web host, and another pins the manifest tip on the plugin host. The first build showed the Studio tip on both hosts; the review caught it.

**Left for the owner, not reworded.** #4841 also lists two strings that still say "the engine defines" or "ramp": the links callout in `preview/sections/text-color.ts` and the fallback description in `preview/sections/background.ts`. The approval covers only the Components intro, so both stay as they are.

**Trap for whoever re-verifies.** `docs/public/guides/build-components.md` cites `introPlugin` by its old signature as a `lint-guide-claims` marker. The guide's quoted sentence is unchanged, so only the marker moved, to the new string's opening. CI's `engine` job caught it; a local run of the touched gates did not include that lint.
