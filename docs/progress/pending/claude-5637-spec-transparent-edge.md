## (2026-12-22) — The spec panel names the transparent border, once per box, and says what it is for (#5637)

**What changed.** The Color section of a component's spec panel in Figma lists `color/border/transparent` for each box that keeps one, in all 20 sets, and says why it is there (owner decision, 2026-12-22): a developer has to draw it, or the box is smaller where it has no visible border.

**Why a line and not rows.** A row in every state would repeat one fact up to 48 times on a set, under tables that say "each other state shows what changes". One line per box is true of every member: the box paints this variable or a visible border, never nothing. The test checks that on all 3,214 built boxes.

**Three rows did have to change.** Where a state loses a visible border (a checked, indeterminate or on control in error, once disabled), the table read "none". That was wrong for a developer, so it now names the variable.

**Wallet button and Sign-in button** have members that bind nothing else. "Bind no color of their own" would now be false there, so on a set with this border the line says "no visible color".
