## (2026-12-24) — The sidecar prints a quiet status color's contrast as it shows (#6413)

**What was wrong.** `harbor.ai.json` told agents that 20 correct pairs fail: `text.brand` on `foreground.brand-subtle` read 1.21 against `4.5:1`. `ai-metadata.ts` compared the two hexes and left out the tint's opacity.

**Why nothing caught it.** Two changes that were each right alone. #6067 listed the surfaces a tint is held over beside each pair, when only dark tints were see-through, and `ratio` is the light number. #6206 then made the light tints see-through on a page that isn't white. `#6001 backdrops` worked out the real contrast from the colors, and never read the number printed beside it.

**The change.** A pair with a see-through tint in it, at either end, is measured with `contrastOnSurface`, the engine's own worst-case measure. Every other pair is measured as before, so only Harbor's sidecar moves.

**Held by.** `#6001 printed ratio` in `test.ts`: each printed number against one worked out from the committed colors with that block's own arithmetic, from both ends, on five brands. Putting the hex-only comparison back fails it by name, with 20 entries.

**Found by** using the whole product after 234 merges, on #5976.
