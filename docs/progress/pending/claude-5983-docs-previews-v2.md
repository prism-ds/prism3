## (2026-12-26) — Every component page shows the component (#5983)

**What changed.** Each component page opens on Examples: each value of each axis its Figma set has, one axis at a time, on the pale ground, and on the inverse one where it has an inverse surface (Q-DS2). They are drawings in the Prism3 example brand, and the page says so.

**One drawing function.** They are drawn by `drawPicture` (#6412), the engine function Studio's Components page uses, from the layout plan the plugin builds from. The site build is plain Node, so `docs-pictures.mjs` bundles that function in memory as it loads, in about half a second. The brand's values are one stylesheet, `components/pictures.css`, 4 KB compressed, so a page's light and dark share one drawing.

**What a diff cannot show.**
- The site build takes about 1.2 s longer (3.5 s to 4.8 s, three runs each) and the built site is 1.9 MB larger, 0.2 MB of it compressed pages. Nothing generated is committed.
- Shop Pay has no member at the first style the other wallet buttons open on, so its first example is the `any` member, a mark with no button. How it should look is asked in the PR.
- A value a set has only beside another, such as a flush button, is drawn on the first member that has both.
- Not drawn, because the Figma set has no axis for them: a button's `width`, an icon's `tone`, a row's own states, a field's single style (Number input's included). The test lists each by hand.
- Provider logos are shown on both grounds: some are made for dark buttons. Their page is 115 KB compressed, the largest.
- The anatomy drawing with numbered parts, and the pictures beside Do and Don't, are not here: the plan doesn't say where a part sits, and the pairs were composed by hand in the design.
