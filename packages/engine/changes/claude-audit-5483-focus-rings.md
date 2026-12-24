---
engine: minor
---
Menu item and Tab draw their focus ring inside their own edge (#5483, #6036), as Accordion and navigation items do. Before, the ring sat 2px outside, so it covered part of the item beside it, and a tab list that scrolls cut its top and bottom off. In code, use `focus.ring.offset-field` as the offset, and keep the ring's whole width inside the item. No token changes its name or value.

Reader summary:
- `menu-item`: The focus ring is drawn inside the item, so it no longer covers the item above or below.
- `tab-item`: The focus ring is drawn inside the tab, so it no longer covers the next tab or gets cut off when the list scrolls.
