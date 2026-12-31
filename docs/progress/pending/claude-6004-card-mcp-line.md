## (2026-12-30) — Two build-ui lines stop saying an agent draws its own card (#6004)

**What changed.** `mcp.md` no longer lists "a card you draw yourself" among what `get_tokens` is for, and
`SKILL.md`'s file table says "A screen or any new surface".

**Why / what a diff cannot show.** The skills' rule today is that code leaves a card out and names it, and
the Figma canvas builds a `GAP / Card` frame. #6004's first half made `finish.md` say so; these two lines
still pointed the other way. The rule itself is unchanged, and whether an agent should draw a card, and
with what values, is still the owner's question on #6004.
