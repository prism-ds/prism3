---
engine: minor
---
A brand that turns Button's small size off keeps 24 small variants instead of 96: the text appearance with no icon, which is what Banner, Toast and Password field nest. The rest go with the other small ones when Update file removes a size the brand turned off, and it asks first, as it does today. A brand that keeps small, and every brand with no `componentSizes`, is unchanged. `excludeCoordinates` in a definition can now name an icon axis (`leading` or `trailing`, at `true` or `false`).
