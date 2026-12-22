---
engine: minor
---
The accessibility text of Nav item and Tag now names the surfaces their selected line targets 3:1 on (#5007, owner decision A): `background.primary`, `background.secondary`, `background.tertiary`, `foreground.primary`, `foreground.secondary`, `foreground.tertiary` and `foreground.raised`, measured against the selection tint where there is one. It named the page only. The test suite now holds that ratio on all seven surfaces in every committed brand and mode, for the horizontal and vertical Nav item and for both Tag styles. No token, color or contract changes, so `CONTRACT_VERSION` is unchanged.
