## (2026-12-23) — A usage panel is drawn before the old one is removed (#5898)

**What was wrong.** `drawDocPanel` removed a set's unedited panels first, so they weren't in the new one's way, and only then drew and looked for layers in the way. A designer's note over the panel, or a write Figma refused, left the set with no panel, and links to it broke. A refused draw also left its half-built frame on the open page.

**The order now** is the spec panel's: draw, place, check, tag, then remove. The old panels are left out of what counts as in the way, since they go once the new one is there. The new panel is tagged and its print recorded before the old one is removed, so a failure at any step leaves at least one whole panel.

**A refused draw cleans up after itself.** Everything the draw creates is listed as it is made and removed if it throws: the panel, and any frame, text or block not yet placed in it. Figma puts each new layer on the open page until it is placed. The list is emptied once the panel is tagged, so a later failure can't take a finished panel.

**The run's words.** "No usage panel for badge: …" was no longer true with the old one still there, so it reads "The usage panel for badge stays as it was: …" (DRAFT). A set with no panel keeps the old wording.

**Trap for tests.** "About this library" is redrawn on the Cover page by each run in this shim, so a comparison of every page's layers moves for that alone.
