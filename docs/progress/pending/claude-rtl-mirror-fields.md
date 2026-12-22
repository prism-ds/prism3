## (2026-12-22) — RTL: the last mirror fields the seven form components need, and the resize grip (#5657, #5510 PR 2)

**What changed.** `content` and `textStack` in Checkbox row and Radio row say `reverses`. Textarea's `gripGlyph` says `mirrors` (Q4005.1 A), and `resize-grip` joins `RTL_MIRRORED_GLYPHS`, because the part is an instance of `icon/resize-grip` and only the listed glyphs are drawn mirrored. That is all five parts the build plan's PR 2 names. The other 25 parts on #5657 are outside the seven form components and stay listed in `RTL_UNSTATED`.

**No left-to-right plan moved.** All 10,406 projected plans, compared byte for byte with `main`, are the same, `codeOnly` text included. Of the mirrored plans, 13 changed: the six members each of Checkbox row and Radio row, and the grip icon.

**Why the prose was left alone.** The #3986 arm wants a def's right-to-left prose to state what its fields state, and Textarea's says the resize handle moves to the bottom-left corner without the word "flip". A plan carries that prose, and each member's stamp hashes the plan, so one added word would list every existing Textarea as "to update" in Update file with nothing to redraw. The arm's phrase list reads the sentence as the flip instead. That is the sentence the owner's decision rests on, and deleting it still fails the arm by name.

**The trees are typed, not derived.** `#5510 … mirrors as written by hand` now covers all seven form components, with the grip's corner in the printed tree, and the grip's mirrored path is a literal.

**Trap.** The grip's own check in the `RTL_UNSTATED` walk flagged any icon in a corner, whatever it said, so filling the field alone could never have cleared it. It now flags one that says nothing.

**What the mirrored set still can't do.** No executor reads `cornerEdge`, so the grip would still be placed at the bottom right. Text that fills its width carries no alignment, so Select's, Textarea's and the message's text would stay at the left. Nested instances keep their left-to-right names, so a mirrored Checkbox group still holds left-to-right rows, and Textarea's grip is still `icon/resize-grip` as core draws it. Those are PRs 5 and 6 of the build plan on #5510.
