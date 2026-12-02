## (2026-12-02) — Animation styles: an exit slide plays out (#4755)

The real-host check RESULT 112 (2026-12-01) read `Dialog / bottom / exit / panel` with Position `type: slide_in`.
Position's `type` takes `slide_in`, `slide_out` or `custom`, and defaults to `slide_in`. `write-animation-styles.ts`
never wrote it, so every exit slide slid in. Fades behaved the same way before #4690.

- **The fix.** A `slide` entry now writes its `type` by half: `slide_in` on an enter, `slide_out` on an exit. The `takes()`
  guard covers it, and the names sit in `FIGMA_POSITION_PROPS`, beside the Scale and Opacity consts. `custom` is never
  written.
- **What is held.** A `travel` entry also lands on `Position`: the Tabs underline, the Switch thumb and the Segmented pill,
  each a `change` half. Which `type` a travel should play is not settled. It writes none, as the Tabs cross-fade writes no
  Opacity `type`, and a HELD arm pins that. Filed as #4765. That is a correction to the issue's premise that the `change`
  half had no Position entry.
- **The shim.** `HOST_ENUMS.Position.type` holds the three recorded values, so a value outside them is refused.

Tests: `test-write-animation-styles.ts` adds four #4755 arms. One checks the bottom panel's two halves, typed by hand.
Two check every exit slide and every enter slide, each counted from the plan's slide entries on the typed
`EXIT_PATTERNS` / `ENTER_PATTERNS`, never from `half`. The fourth is the HELD travel arm. These mutations each fail by
name: always `slide_in`, enter and exit swapped, and a value outside the enum. The executor walk is not touched.

Still owed: the Mac check. Play `Dialog/bottom/exit/panel/default` and see it slide out downward.
