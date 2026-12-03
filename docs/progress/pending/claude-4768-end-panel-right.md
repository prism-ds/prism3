## (2026-12-02) — Animation styles: the end panel enters from and leaves to the right (#4768)

Since #4766 a dialog panel's exit writes `Position` `type: slide_out`, but the end-side panel still wrote no
`direction`, by owner decision Q-4707-1 C. The host defaults `direction` to `left`, so the end panel left across the
screen, toward the start edge. **The owner moved off C to A, always `right` (2026-12-02, #4768 comment 7334551861).**

- **The change.** `FIGMA_SLIDE_DIRECTIONS.end` is `'right'` in `apps/plugin/src/write-animation-styles.ts`, so
  `Dialog/end/enter/panel/default` writes `slide_in` with `direction: right` and `Dialog/end/exit/panel/default`
  writes `slide_out` with `direction: right`. The reduced end panel fades without a slide, so it writes no direction.
  Plugin only: the engine plan already carried `from: end`, so no engine behavior moves.
- **Misses.** The default brand's misses drop from 6 to 4: only the four own-size distances remain. The end panels'
  style-guide rows no longer say the edge is not carried.
- **Test.** The held Q-4707-1 C arm in `apps/plugin/test-write-animation-styles.ts` is now the #4768 arm, with
  `right` typed by hand for both end patterns (docs/34). Mutations, each failing by name: mapping `end` to `null`
  (the #4768 arm, plus the not-carried, miss-count and row arms), mapping it to `'left'` (the #4768 arm), and
  dropping the `direction` write (the #4768 and #4707 arms and the silent-drop arm).
- **Left open.** A right-to-left brand would want `left`; the owner left that as a later follow-up.
