## (2026-12-26) — Choice tile and its group can be drawn right to left (#6546)

**What changed.** A brand can list `choice-tile` and `choice-tile-group` in `rtlComponents` (owner decision Q-RC13 A). Each gets
48 variants, so the list goes from 269 to 365. The panel lists, builds and updates them like the others.

**Two rows and no new rule.** Every part of both already said how it mirrors, and neither executor changed, so there is no
executor revision and no place needed in the drawing line. Both executors draw the same 365 members.

**What is cut and what isn't.** A tile keeps rest and disabled, as every right-to-left set does. The group has no states, so it
keeps all 48: four column counts, one or several, three sizes, two statuses. Textarea's shorter list was the owner's own
decision, so nothing was cut here on the same pattern.

**The first tile is `tile1`, at the right.** The line's layers are listed the other way round, so a designer who adds a tile in a
right-to-left line puts it first in the layer list, at the left. One column keeps its order.

![Choice tile and its group beside their right-to-left sets](../../assets/6546-choice-tile-rtl.png)

Drawn in Chromium from the layout plans, by a scratch copy of the picture tool that also reads right-aligned text; the
right-hand column uses the brand's Arabic sizes.
