## (2026-12-22) — Button icons are 16, 18 and 20px, matching the fields (#4017, PR 2)

**What changed.** `size.{medium,large}.icon` on the three Button sets bind `icon.size.xs` (18px) and `icon.size.sm` (20px), where they were 20 and 24px. Small stays 16px.

**Why / what a diff cannot show.** The pending spinner is chosen by the token the icon slot binds, so it follows on its own, but only because the icon size rename gave Spinner an 18px size: a slot on a step no Spinner size binds throws. No executor code moves, so `EXECUTOR_REVISION` stays put.

Button left `lint-rung-names.ts`'s `ICON_OFFSET_DEFS` for `ICON_PX_LADDERS`, which types all three sizes in px. The old arm read the default size only, so a wrong large icon passed it.

The Spectacular fixture lost its three `icon/size/md` lines, the old large icon. It is a recording of a real file, so the new 18px binding was not added by hand; it needs a new Spectacular run.

Toggle button, Tag, Tab, Segment, Pagination, Accordion and Sign-in button stay at 16, 20 and 24px here. They follow in their own PR (owner Q-FG3 A on #4017).
