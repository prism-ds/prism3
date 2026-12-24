## (2026-12-24) — Every component page shows the component (#5983)

**What changed.** Each component page opens on Examples: every style, size and state its Figma set has, on the pale ground, and on the inverse one where it has an inverse surface (Q-DS2). They are drawings in the Prism3 example brand, and the page says so.

**One drawing function.** They are drawn by `drawPicture` (#6412), the engine function Studio's Components page uses, from the layout plan the plugin builds from. The site build is plain Node, so `docs-pictures.mjs` bundles that function in memory as it loads, in about half a second. The brand's values are one stylesheet, `components/pictures.css`, 4 KB compressed, so a page's light and dark share one drawing.

**What a diff cannot show.**
- A value a set has only beside another, such as a flush button, is drawn on the first member that has both.
- Not drawn, because the Figma set has no axis for them: a button's `width`, an icon's `tone`, a row's own states. The test lists each by hand.
- Provider logos are shown on both grounds: some are made for dark buttons. Their page is 115 KB compressed, the largest.
- The anatomy drawing with numbered parts, and the pictures beside Do and Don't, are not here: the plan doesn't say where a part sits, and the pairs were composed by hand in the design.
