---
engine: minor
---
In dark, shadows are black at 2.5 times the strength of light's, where they were tinted and fainter (#5792). A dark mode that sets `modeLevers.<mode>.shadow.tint` keeps its color. A brand-wide `shadow.tint` now colors light's shadows only; set it on the dark mode to tint dark. A second brand's dark shadows are always black. In high contrast dark, `foreground.raised` is `neutral.850` on the black page, and text, icons, borders and fills step to clear their limits on it. Light and high contrast light don't change, and no token name moves.
