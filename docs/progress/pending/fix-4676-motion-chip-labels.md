## (2026-11-28) — Motion stage: three chip labels and the caption follow the owner's wording (#4676)

The owner's decisions on #4676 (2026-11-28), after #4665 shipped the stage: `pressed` reads "Press",
`pressed/release` reads "Release", and `segmented/select` reads "Segmented control select". The other 19 chip labels
stay as #4665 shipped them. The caption under the stage now leads with the chip label instead of the engine name, so
"dialog/bottom/enter · a bottom sheet or a full-screen dialog" becomes "Bottom sheet enter · a bottom sheet or a
full-screen dialog". The placement after the dot is unchanged, and a specimen's caption is still its preset's name.

### The change

- **Studio.** `patternLabel` (`apps/studio/src/preview/motion.ts`) still composes the labels, and an `OWNER_LABELS`
  map takes the three the owner worded differently. The stage's caption (`motion-stage.ts`) reads the same
  `copy.pattern` the chips do.
- **The gate, #4676 item 2.** `test-plays-the-data.ts` replaces the weak arm "chips show labels, not engine names",
  which passed any label without a `/`, with `CHIP_LABELS`: all 22 labels, typed by hand in the gate and never derived
  from `patternLabel` (docs/34). Every chip's text must equal its row, and a pattern with no row fails. Each pattern's
  caption must start with its label, in every brand and mode. Item 1 (bar length and offset) stays open on #4676.

### Evidence

Each mutation ran on a committed tree and was restored with `git reset --hard`.

| Mutation | Fails by name |
|---|---|
| `OWNER_LABELS.pressed` "Press" → "Pressed" | `prism3: Used by press's chip 'pressed' reads "Press" (… reads "Pressed")` |
| Caption back on `chosen.name` | `prism3 light: pattern 'dialog/enter': the caption starts with its chip label "Dialog enter" (… says "dialog/enter · a centered dialog")` |
