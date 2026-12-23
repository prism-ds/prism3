## (2026-12-23) — Seven engine faults that shipped a wrong value with every gate green each fail a test (#6157)

**What changed.** Seven tests in `packages/engine/test.ts`, one for each fault in #6157. No shipped file moves.

**Why nothing failed before.** Each fault was put in again on `00acd42`, all seven at once with `regen.ts` run after, and the engine suite and the gates beside it still passed. Three (the fluid type sizes, the label inset's scope, the generic font fallback) are only visible to `regen --check`, which goes green once the wrong output is committed. The other four sat where every fixture held a value that hid them: a merge whose fixture never put the same color in an instance on two pages, number-like text with no exponent in any name, custom modes that never took each other's next number, and no pair within 0.005 under its floor.

**The expected values are typed.** The fluid type table holds the phone and desktop sizes by hand and works each `clamp()` out as a browser would, so it does not call `fluidClamp`. The contrast pair is a hex pinned at 4.4985:1. It fails twice, because an icon takes the color of the text it goes with.

**For whoever re-verifies.** The web theme fallback is checked in the loop that already builds every example brand, so it adds no build. The shadcn fonts are in the registry item, not in the CSS file.
