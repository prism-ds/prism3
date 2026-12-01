## (2026-11-30) — Animation styles write each entry's delay and a slide's edge (#4707)

The 2026-11-29 Mac check on #4694 (#4690 comment 7260597183) read `delay` on all seven Figma animations and
`direction` on `Position`. So two values #2857 recorded as "not carried" are now written, in
`apps/plugin/src/write-animation-styles.ts`:

- **Delay.** Every entry binds its preset's delay variable, `<root>/motion/preset/<name>[/exit]/delay`. These are
  published TIMING variables in seconds, the same as duration, so the delay is bound just as duration and easing are.
  It binds whether the delay is zero or not, so a brand that re-points a preset's delay re-times every style on it with
  no style rewritten. A file without the variable gets the value in seconds, the unit the Mac probe on #4694 recorded
  (comment 7283831907). `NOT_CARRIED.delay` is gone.
- **Slide edge.** It is written as `direction` (`FIGMA_SLIDE_DIRECTIONS`): `bottom` → `bottom`, and `below` (the
  toast's nudge up) → `bottom`. **`end` stays not carried, by owner decision Q-4707-1 C (2026-12-01).** An inline end
  is the right side in a left-to-right product and the left side in a right-to-left one, but a Figma style holds only
  one direction. The two end panels keep their named not-carried miss, as before.
- **What the host accepts.** The real-host Mac check (RESULT 112, 2026-12-01, #4758 comment 7328674251) recorded
  `direction` as `left, right, top, bottom, top_left, top_right, bottom_left, bottom_right`, default `left`, the side the
  element slides from or to. The shim's `HOST_ENUMS.Position` now holds exactly those eight values.
- **Misses.** The default brand's misses drop from 9 to 6: four own-size distances, plus the two end edges.

Tests: `test-write-animation-styles.ts` adds typed arms for delay and direction. Each count comes from the plan's
entries on patterns typed in the test, never from `from` or `half`. The held Tabs cross-fade arm is unchanged, though
its props filter now drops `delay` along with duration and easing. These mutations each fail by name: dropping the
delay, writing `top` for `bottom`, writing the raw edge (`below`, which the shim refuses), mapping `end` to `right`, and
writing the delay in ms.

The executor walk is not touched: `lint-executor-revision` holds revision 77. A Position exit writes no `type`, so it may
play the host's default, sliding in. That is filed as #4755, not fixed here.
