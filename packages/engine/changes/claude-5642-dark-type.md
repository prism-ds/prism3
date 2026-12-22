---
engine: minor
---
A brand whose Dark sets its own font family, weight or italic default no longer adds a `dark` mode to the `core` collection in its Figma emission (#5642, owner decision Q3 A): Figma uses Light's type in Dark. A brand with no other per-mode type now emits one `core.font.json` instead of `core.font.Default.json` and `core.font.dark.json`. The token files, the overlays and the CSS keep Dark's own type, unchanged. A plain custom mode with its own type still adds its mode. New export on `@prism3/engine/figma`: `darkHasOwnType(theme)`. `CONTRACT_VERSION` is unchanged: no token name moves.
