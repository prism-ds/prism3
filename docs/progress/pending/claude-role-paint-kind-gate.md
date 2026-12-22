## (2026-12-22) — A gate keeps each color role on its own kind of paint (#5564)

**What changed.** `lint-paint.ts` gains arm 7. A border role paints only a stroke, a text role only text, an icon role
only an icon, a surface or fill role only a fill. It reads every state and every projected member of every component.

**What it found.** Nothing the owner has not approved. The 24 crossings drawn today are listed as exact rows under their
decisions: the Progress bar and ring (9, revisit is #5640), the List bullet (1), a mark on a disabled fill (3), the Switch
thumb on its on track (1), and the text caret in its own role (10). A row that is no longer drawn fails as stale. The
rows that rest on a widened description also fail if the committed description loses the wording.

**Why an arm, not a new gate.** It asks one more question of the plans `lint-paint` already walks, over the same grid.
Arm 5's oracle, the Figma scopes, could not carry the rule: the scopes allow an icon role on a shape, so they pass
every crossing #5564 fixed by name.

**The trap for whoever edits it.** The kind of paint is read off the plan's node, never the def's slot name. A drawing
a def owns is the one case the node cannot settle: the tooltip's arrow and the Image marker are both outlines. Those are
typed by hand in `INLINE_GLYPHS`, and an unlisted one fails until someone says which it is. That list types the Spinner's
ring as an icon, because the owner's spec inks it as the icon it stands in for.

**Not covered.** A binding only code uses is never drawn, so it is not read. The table also says which kind a role
paints, not whether it is the right role of that kind.
