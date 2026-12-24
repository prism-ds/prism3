## (2026-12-24) — Motion's settings fit a 320 window (#6477)

**What changed.** At 320 wide, which is 400% zoom on a 1280 screen, Theme › Motion no longer scrolls sideways. In a narrow settings pane the button
that shows the unused presets ("4 more that no component uses yet") wraps its words where they don't fit on one line.

**Why / what a diff cannot show.** The tiles were what ran off the edge, 7px past it, and they weren't the cause. The button's words don't wrap by default, so
it held the whole group 40px wider than its card, and the tiles filled that width. With the group back at its card's width, the tiles stand one in a row at 320.
