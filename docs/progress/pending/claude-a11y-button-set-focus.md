## (2026-12-24) — Focus goes to Add button set after the last button set is removed (#6372)

**What changed.** On Color › Interactive, removing the last added button set by keyboard puts focus on "Add button set". It went to the page
body. Nothing is drawn differently.

**Why / what a diff cannot show.** #6361 sends focus to the Add that ends a list, found by its `<x>-add` hook. This page puts that hook
on the box around the button, because the box also holds the line above it and the form, and a box takes no focus. The
review of #6361 found it. Moving the hook would break the suites that read the box, so `keepFocus` looks inside it.
