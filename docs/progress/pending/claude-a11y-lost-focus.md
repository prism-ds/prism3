## (2026-12-24) — Focus stays on the page after the last row is removed and after "Already in this file" closes (#6327, #6324)

**What changed.** Removing the last added color, breakpoint or font puts focus on that list's Add button. Closing the conflict list puts
focus back where it was in the Updates drawer. Nothing is drawn differently.

**Why / what a diff cannot show.** `keepFocus` found the next Remove by its hook and its place on the whole page. With one list that
works until the list is empty. With a list for each palette it was worse: removing one palette's last color moved focus to
another palette's Remove, so a second Enter deleted from a list nobody was in. It now finds the list first, by the Add that
ends it, and the one change covers the three pages. The conflict list keeps the key of the control it took focus from, not
only the node, because the drawer under it repaints.

**Trap.** A new list whose Add isn't named `<x>-add`, or isn't drawn after its rows, falls back to the old rule.
