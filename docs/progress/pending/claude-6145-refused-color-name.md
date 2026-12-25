## (2026-12-24) — A brand color name that is refused says why (#6145)

**What changed.** On Color › Palettes, a refused name still goes back to the old one, and the reason now shows under that color, with the setting marked Refused. It goes at the brand's next change. An empty or unchanged name says nothing.

**What a diff cannot show.** `renameBrandColor` now returns the reason, or null once renamed, as `removeBrandColor` does. The engine's own refusals keep its words; the three Studio lines (`COLOR_NAME_COPY`) are DRAFT.
