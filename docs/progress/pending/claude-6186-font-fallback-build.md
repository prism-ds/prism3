## (2026-12-23) — A build no longer counts a missing font as bindings Prism3 couldn't make (#6186)

**What changed.** On a computer without Google Sans, building Sign-in button said "⚠ 36 bindings Prism3 couldn't make". The 36 are its Google labels (3 styles × 3 sizes × 4 states): each reports one refused font load, and each then takes Roboto Medium, the fallback the component declares. The build now says what Update file has said since #4068: "Google Sans Medium isn't installed, so 36 labels use Roboto Medium, as the component allows." The verdict is ✓ when nothing else missed, and a set built first is read the same way.

**Where.** `buildOne` in `main.ts` runs the update's own `splitFontFallbacks` over the executor's misses and says its `fallbackLine`. #4068 fixed only the update's path. The executor and the definition are unchanged: nothing was wrong with either. When the fallback isn't installed either, every miss still counts.

**Strings.** No new wording. The line is #4068's, still DRAFT for the owner, now also shown after a build.

**Why no test showed it.** No build test through `main.ts` used a computer without the font. `test-build-completed.ts` now builds Sign-in button on one.
