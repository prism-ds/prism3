## (2026-12-23) — Reset to last save is a boxed button beside Updates (#5866)

**What changed.** Reset to last save has a box, as the bar's other buttons do. In the plugin it is just before Updates; on the web, which has no Updates, it stays beside the brand switcher. It resets at once, and the same place is then "Undo reset" until the next edit: in words, or as an icon with a tooltip in a small window. "Undo load" stays by the brand switcher. These are the owner's decisions of 2026-12-22 on #5866, PR 3 of 3. They replace Reset's place and look, and the separate Undo reset button, from #4808.

**One button, not two.** Undo reset is the Reset button with another icon, name and action, so focus stays on it and nothing beside it moves places. That made a double-click on Reset undo itself, so the second click of a double-click is ignored.

**What a diff cannot show.** With nothing to reset, the box keeps its edge, in the disabled outline button's color. The bar's icon buttons had no edge when disabled, and a box that came and went as the theme changed would have moved the eye each time. The icon for Undo, Tabler's `arrow-back-up`, was added with `vendor-icons.mjs` at the version already in use.
