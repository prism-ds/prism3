## (2026-12-05) — Motion def prose: field message, tag and tag group name what the owner decision binds

### What landed

- **Field message.** `motion` is `motionOf(['fade/in'], …)`: the message enters on the shared `fade/in` pattern, and its
  layout-shift sentences stay as the def's own notes. The pattern keeps its fade under reduced motion (R7), so the
  reduced form moves from "snaps in with no fade" to a fade on `motion.preset.fade.duration-reduced`. It joins the
  typed Q-PT16 A pattern owners in `test.ts`.
- **Tag.** Enters on `motion.preset.pop` from 95%, the popover's start scale, in place of a 90% of its own; leaves on
  `motion.preset.fade.exit`, then collapses on `motion.preset.expand`. The reduced form names the two reduced
  durations it fades on.
- **Tag group.** A tag that changes line travels on `motion.preset.move`, in place of "the same duration".

### Gate arm (`lint-motion-literals.ts`, half 4d)

`DECIDED_DEFS`, typed from the owner decision, holds the three defs outside the skill's recipes: DEF DECIDED PATTERNS
(the def's `motion.patterns`), DEF DECIDED UNNAMED (each decided name cited in its field) and DEF DECIDED SCALE (every
percentage in the def's motion prose is the named pattern's start scale, read from `MOTION_PATTERNS`). They are not in
`RECIPE_DEFS`, because that map needs a skill recipe with a `**Reduced:**` form, and the decision added none.

### Traps

- `expand` is an in-place preset with no `.exit` half, so the tag's collapse names `motion.preset.expand`, as the
  accordion's collapse does. The decision's "expand's exit half" names the closing direction, not a token.
- `fade/in` is a shared pattern, so the field message's generated sentence reads "The element fades in"; the def's
  own notes follow it.
- The tag's selection sentence (tint and outline crossfade, check mark scales in) still names no token; the decision
  did not cover it. Filed as #4955.
