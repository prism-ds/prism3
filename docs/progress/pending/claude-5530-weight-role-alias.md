## (2026-12-17) — A per-mode weight override records its provenance (#5530)

**What changed.** A mode that moves a weight role (`modeLevers.<mode>.weights`) now writes `aliasOf` on its `$extensions.prism3.modes.<mode>` entry, as the base leaf and the per-mode family overrides already do (`packages/engine/tree.ts`). The overlay copies a mode entry's `aliasOf` (#1257), so before this a moved weight had no provenance to copy.

**Why.** Found while building #5384. Brand B's `weights: { max: 400 }` made `lint-overlay-provenance` (arm D) fail on the prism3 example. No committed example on main moves a weight per mode, so the gate never saw one. No committed artifact moves.

**Test.** A new engine arm, `#5530 D-typo(b)`, sits beside the existing `D-typo(b)` arm and checks the dark weight override's `aliasOf`. It fails by name without the fix.
