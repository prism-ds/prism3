## (2026-12-05) — The motion distance reaches Figma: motion/distance/nudge aliases space/100 (#4589)

`motion.distance.nudge` (#4597) had no Figma form. The `motion` collection now carries `<root>/motion/distance/nudge`,
a FLOAT with scopes `[]` aliasing `<root>/space/100`, and the toast's slide binds it. No new token: the DTCG and the
contract are unchanged; only the Figma emission moves (ENGINE_VERSION minor).

### What changed
- **Emission** (`emit-figma-dims.ts`): one FLOAT row per `motion.distance.*` leaf, aliasing the space step the leaf
  names, scopes `[]` (no Figma scope names a motion; #2602 refuses `ALL_SCOPES` on a FLOAT). `MOTION_FIGMA_COVERAGE.distance`
  is `FLOAT` now. A distance that does not alias a space step throws.
- **Both motion writers bind across collections.** `applyVarCollectionPlan` (Apply Theme) and the paste path's
  `motion-vars` pass look up an alias target they did not write in the whole file, by name. A name held twice binds
  neither and is a named miss (`… (the file holds two)`), never a guess. `motion-vars` now takes a FLOAT row and writes
  its scopes; TIMING and EASING rows still write none. Apply runs motion after the FLOAT axes, so `space/100` exists.
- **Animation styles** (`figma-animation-styles.ts`, `write-animation-styles.ts`): a `distance.*` token names its
  variable, and the slide's `distance` binds it. A file without it gets the px and a named miss, as a missing delay does.
- **TokenPress** types an unscoped `motion/distance/*` FLOAT as a `dimension`, by name, as it does `motion/stagger`.

### The trap the gates found
TokenPress types a FLOAT by its scopes, so a scopeless distance exported as `number` while its alias pointed at a px
dimension. The exporter-agreement gate refused it as a TYPE disagreement (ARM 1, a rule at 0), and read-back parity
as RETYPED. The scope stays `[]` as the issue proposed; the fix is the name rule in TokenPress, the precedent of #2394
and #2423. A readback-parity exception was tried first and dropped: it would have let the type loss through.

### Gates
`test.ts` (emission row, plan row, paste rows and an executed paste over a file holding `space/100`, missing and
doubled), `test-write-animation-styles.ts` (the toast binds the variable; without it 8px and a named miss),
`test-readback-parity.ts` (Apply's file holds the FLOAT bound to `space/100`; a hand-built executor arm for bound,
missing and doubled; motion round trip includes `dimension`), `tools/exporter-comparison` (the `motion.distance.`
bound is gone, the path now pairs), TokenPress `motion-distance-dimension.test.ts`.
