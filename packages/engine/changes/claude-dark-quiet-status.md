---
engine: minor
---
In dark, the quiet status backgrounds (`foreground.{brand,success,warning,danger,info}-subtle`) are the solid status fill at `opacity.20`, see-through, where they were a solid near-black palette step (#5792). In the token files their dark value is a translucent color with a `tint` naming its two sources; in Figma it is an alias at an opacity. Status text and icons, links and the primary control's text take a lighter step where they sit on one. A brand's own dark step for the role stays solid. Light and high contrast don't change, and no token name moves. The MCP's `score_consumption` measures a pair on one of these backgrounds as it shows over the page and cards.
