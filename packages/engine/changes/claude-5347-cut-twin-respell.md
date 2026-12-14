---
engine: minor
---
The face table can now say a face ships no italic (#5346). `NO_ITALIC` in `face-weights.ts` lists Clash Display, so `knownCutsOf` reports its six weights upright only, and an italic asked of it draws the nearest upright cut in the Type page instead of a slant the face doesn't have. In the plugin, a cut's `brand` twin is now spelled for its own brand's family before the variable stage writes it (#5347), so a brand whose family spells a cut its own way, such as `SemiBold Italic`, no longer resolves to a cut that family lacks. No emitted artifact moves, and `CONTRACT_VERSION` is unchanged.
