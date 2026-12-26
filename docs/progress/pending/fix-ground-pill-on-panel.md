## (2026-12-24) — The token chip under "View style guide on" takes the panel's colors (#6416)

**What was wrong.** With the panel dark and the preview on Light, the `color.background.primary` chip on Theme › Brand was a white box on dark gray. #6209 moved its row out of the brand's card and onto the panel, and the chip kept the brand's colors.

**The change.** One rule in `chrome.css`: in that row the chip has no fill of its own, and takes the panel's line and text colors. It is still the same chip, with the same name and tooltip.

**Held by** `#6416` in `test-chrome.mjs`'s 4186 section, on Brand, in Studio and the plugin, light and dark, at 380 and 1280. Dropping the rule fails it by name.

**Found by** comparing pictures of the whole product before and after 234 merges, on #5976.
