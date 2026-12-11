## (2026-12-05) — Tag's selection motion names motion.preset.state, with no scale on the check mark

### What landed

- **Tag.** The selection sentence in `motion.enter` names a token: the tint and the outline change on
  `motion.preset.state` (the `hover` pattern's state change), and the check mark fades in on the same, with no scale
  (owner decision on #4955, 2026-12-05: state and crossfade, no scale). It used to say the tint and outline "crossfade"
  and the check mark "scales in", naming no token. No new number, preset or pattern.

### Gate arm (`lint-motion-literals.ts`, half 4d)

- `DECIDED_DEFS.tag.enter` now also holds `motion.preset.state`, so a dropped binding fails as DEF DECIDED UNNAMED.
- A new `unscaled` field on `Decided` lists parts the decision keeps unscaled (`check mark` for the tag): any sentence
  of the def's motion prose that names the part and says "scale" (but not "no scale") fails as DEF DECIDED UNSCALED.
  Three hand-typed self-check cases hold the arm, including one that reads `motion.reduceMotion`.

### Traps

- The arm reads the part by name and by sentence. A sentence that scales the check mark under another name ("the
  mark", "the check") passes; the reviewer holds that.
- `motion.reduceMotion` does not mention the selection. Under reduced motion the state change plays on
  `motion.preset.state.duration-reduced` like any hover; whether the def should say so is left to the owner.
