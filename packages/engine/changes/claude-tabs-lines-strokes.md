---
engine: minor
---
Tabs draws its lines as strokes (#5564, owner decision T1). The tab list's 1px baseline and a tab's 2px bar were small filled boxes painted with border roles. Each is now a stroke on the bottom side of the same box, drawn inside and as thick as the box, so a border role paints a stroke. The roles and thicknesses are the same: `border.primary` for the baseline, `interactive.primary.indicator.*` for the selected bar, `border.secondary` at hover and pressed, `disabled.border` when disabled. The bar still paints over the baseline. No token is added or renamed. In a Figma file, Update rewrites existing tabs in place.
