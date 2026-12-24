## (2026-12-24) — A press reaches all of a name on Motion's timeline in a narrow pane (#6423)

**What changed.** Where the timeline stacks, each lane started 3px into the name's 24px button, and the bar took the press there.
The name now sits above the bar (`z-index`, `styles.css`). Nothing moves.

**What a diff cannot show.** The overlap follows the pane's width, not the window's. At 760 the preview has the window to itself
and doesn't stack; at 830 it stands beside the settings and does. So the check runs at 1280, 830, 760 and 380. The names touch
each other, so one that starts between two pixels gives up to one of them to the next name; the check allows that and nothing else.
