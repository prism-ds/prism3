## (2026-12-30) — A gate measures nested parts on the fill their host lays under them (#3038)

**What changed.** `lint-paint` has a ninth arm, combined contrast. It draws every component set, opens each nested component where its host puts it, and measures each text, glyph and focus ring on the fill behind it: 569 distinct rows, in 44 brand-modes, at the default settings and under each of the 8 setting options that recolor a component. Nothing on `main` fails. It is the second of five PRs for Banner Bold.

**Why.** Every contrast check measured a component on its own ground. A solid banner could have nested a button, a link and a close icon that each passed alone and couldn't be read there.

**What a diff cannot show.** The plan's trial run flagged 23 pairs. All were measuring errors, and each shaped a rule: a see-through fill is blended over every ground it can sit on; a fill bound to the transparent primitive paints nothing (its hex reads as black); a nested control whose state the host sets is read in that state only, so Choice tile's radio is not given a ring the tile draws; and Pagination's hidden copy of the number, clipped to no height, shows nothing. One pair is explained in a list instead: the Slider thumb's ring crosses its rail at two points.

**Why an arm and not a new file in CI.** It asks one more question of the same plans, brands and modes. Its code is its own module, `combined-contrast.ts`.

**A trap.** No host on `main` fills itself with a solid color under an enabled nested part, so the real sets alone could not show that the arm works. It plants a solid banner: with no inks, eight named parts have to fail; with the on-tone inks, none may.
