---
engine: minor
token-contract: additive
---
A selected segment is one step lighter than its track in dark, so it reads as raised in both light and dark (#5483). It has its own color role, `color.foreground.selected`. A disabled selected segment takes `color.disabled.on-fill`, so its label keeps at least 3:1 on the lighter fill.

Neutral controls hover with the plain neutral wash, 10% on hover and 20% pressed, on a brand that uses the tinted wash. Their own tint was a gray over a gray, and in dark it hid the hover on a segment and nearly hid it on a menu item. Such a brand now has `interactive.neutral.overlay.*` too. Brands on the neutral wash, a solid fill or no hover fill don't change.

Reader summary:
- `segmented-control-segment`: The selected option is one step lighter than its track in dark. A disabled selected label is a little stronger.
- `button-neutral`, `choice-tile`, `flush-icon-button`, `icon-button-neutral`, `menu-item`, `pagination-item`, `tag`, `toggle-button`, `toggle-icon-button`: On a brand with the tinted wash, hover and pressed use the plain neutral wash, so they show on every surface.
