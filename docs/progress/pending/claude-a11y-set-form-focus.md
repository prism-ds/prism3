## (2026-12-24) — Removing the last button set never leaves focus on the button that adds one (#6422)

**What changed.** On Color › Interactive, with the Add button set form open, removing the last added button set by keyboard puts focus on the form's color menu.
It went to the form's own Add, so a second Enter added a set nobody asked for. With the form closed, focus still goes to Add button set.
