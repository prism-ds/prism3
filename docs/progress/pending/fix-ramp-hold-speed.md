## (2026-12-24) — A held brand ramp finds the gamut's edge once at each lightness (#6505)

**What changed.** `shapeOf` (`ramp.ts`) asks `maxChroma` once for each lightness and gives the answer to the arc and the hold both; it asked three times. `maxChroma` (`color.ts`) works out the hue's sine and cosine once, not at each of its 28 halvings.

**Why / what a diff cannot show.**
- Holding color strength (#6217) made `brandTheme` about four times slower: the default brand went from 6.6 to 30.7 ms, and Studio and the plugin run it for every edit. It is 13.1 ms now. It can't go back to 6.6, because a held step is searched for and the arc's isn't.
- **No value moves, and not only after rounding.** Every operation left is the same one on the same numbers. Writing the cubes in `oklabToLin` as products would be faster still, but about a quarter of them differ in the last bit, so that was left.
- **The test counts cosines.** A time would depend on the machine, and a count of calls would need a hook in the engine.
