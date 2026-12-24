## (2026-12-24) — A press reaches the whole of a timeline name in a narrow panel (#6423)

**What changed.** On Theme › Motion in a narrow window, each name on the stage's timeline sits above its bar, and the bar covered the
last 3 to 4px of the name's button. The button now lies over the bar there. It looks the same.

**Why / what a diff cannot show.** The two overlap because the button is taller than its row, which keeps the rows as close as they were (#6334).
Giving it the room instead would have spread the rows. The 3px the bar gives up open the same editor.
At 760 the issue's numbers no longer hold: one pane shows there since #6338, so the stage is wide enough for the bar to sit beside the name.
