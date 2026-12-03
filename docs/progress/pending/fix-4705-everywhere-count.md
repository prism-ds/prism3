## (2026-11-29) — Motion editor: the "everywhere" button counts the patterns its edit actually re-times (#4705)

The track editor's "fade everywhere · N patterns" button now counts the patterns this particular edit changes (owner
decision A, 2026-11-29), not every pattern the preset plays in. With no brand edits, fade → move changes only fade's
easing, so the button reads 4 (the entrances); fade → pop moves the duration step that fade's exits follow, so it reads
8. An exit half's count stays its own patterns. "Used by" still lists where the preset plays, unchanged.

### How it counts
- `everywhereReach` (`apps/studio/src/state/track-input.ts`) resolves the brand with the engine before and after the
  real write (`presetEverywhere`), then counts each pattern whose resolved timeline differs: each track with the preset
  half it plays. The brand is put back byte for byte, nothing rebuilds. The follow rule (an exit follows its entrance
  for duration only, `exitStepOf`, and not when the brand set the exit's duration) is the engine's, never restated in
  the studio. A brand the engine refuses falls back to where the preset plays, which overcounts, the safe side.
- The stage reads the count from the caller (`TrackEdits.reach`), since only the caller holds the brand.
- `patternsReachedBy`'s doc comment now promises where the preset plays, not what an edit re-times. Comment only: no
  engine behavior or emission moves, so no change note.

### Tests
- `test-motion-input.ts` section 7: typed pattern lists for fade → move (4), fade → pop (8), fade exit → pop exit (4),
  an exit with its own duration (4), the brand unchanged after counting, and the exit half's duration default (the
  #4701 review nit): fade's entrance at moderate puts its exit default at normal, so pointing it at surface's exit is a
  reset, not a write.
- `test-chrome.mjs` section 4571: "fade everywhere · 4 patterns" for move, on both hosts, beside the existing 8 and 4.
