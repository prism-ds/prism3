## (2026-12-25) — Four small accessibility fixes in Studio and the panel (#6422, #6423, #6477, #6490)

**What changed.**

- **Removing the last button set never leaves focus on the button that adds one (#6422).** With the Add button set form open, focus goes to the form's color menu.
  It went to the form's own Add, so a second Enter added a set nobody asked for.
- **A press reaches the whole of a timeline name in a narrow panel (#6423).** On Theme › Motion at 380, the bar covered the last 3 to 4px of the name's button.
- **Motion's settings fit a 320 window (#6477).** That is 400% zoom on a 1280 screen. The button that shows the unused presets wraps its words in a narrow pane.
- **A held Enter on the resize handle is one press (#6490).** A button is pressed again on each key repeat, so the window stepped through its sizes and saved each one.

**Why / what a diff cannot show.**

- A timeline name and its bar overlap because the button is taller than its row, which keeps the rows as close as they were (#6334). The 3px the bar gives up open the same editor.
- Motion's tiles were what ran off the edge at 320, and they weren't the cause. The button's words didn't wrap, so it held the group 40px wider than its card and the tiles
  filled that width. They now stand one in a row there; from 380 up nothing moves.
- Space needed no change: it presses once, as it lifts.
- #6490 stays open: its second half, a 24 × 24px press area for the 16px handle, isn't built.
- Tokens' headings (#6406) were on the same source branch and are left out: #6482 had fixed them.
