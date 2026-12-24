## (2026-12-24) — Four small accessibility fixes in Studio and the panel (#6406, #6422, #6423, #6477)

**What changed.**

- **Tokens' headings go down one level at a time (#6406).** Each group's title (Core, Color, Motion and the rest) is level 2 under the page's title. It was level 3.
- **Removing the last button set never leaves focus on the button that adds one (#6422).** With the Add button set form open, focus goes to the form's color menu.
  It went to the form's own Add, so a second Enter added a set nobody asked for.
- **A press reaches the whole of a timeline name in a narrow panel (#6423).** On Theme › Motion at 380, the bar covered the last 3 to 4px of the name's button.
- **Motion's settings fit a 320 window (#6477).** That is 400% zoom on a 1280 screen. The button that shows the unused presets wraps its words in a narrow pane.

**Why / what a diff cannot show.**

- The headings come from `palSection`, which the previews share. There they sit under the pane's own level 2 title, so the level is the caller's to give.
- A timeline name and its bar overlap because the button is taller than its row, which keeps the rows as close as they were (#6334). The 3px the bar gives up open the same editor.
- Motion's tiles were what ran off the edge at 320, and they weren't the cause. The button's words didn't wrap, so it held the group 40px wider than its card and the tiles
  filled that width. They now stand one in a row there; from 380 up nothing moves.
