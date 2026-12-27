---
engine: minor
---
A selected radio always shows at least 1px between its dot and its ring (#6677, owner decision Q-RD1 A). The two take one color, so a dot that touched the ring read as a solid disc. `radioDot`, the Radio dot size setting, now takes 50, 60 or 70: 80 is no longer a choice. At 60 and 70 the dot is smaller where it used to touch the ring: 6px in the 12px radio at compact density, and at 70, 10px in the 16px radio. The default, half the radio, does not move, so a brand that leaves the setting alone gets the same tokens as before.

A brand saved with 80, in a Figma file or a browser, opens at 70 and says so. A design.md with `radioDot: 80` is read as 70. Code that passes `radioDot: 80` straight to the engine or the MCP server is refused, with the choices named.

The published component format is now `prism3-component-defs/2.0`, because the values its `radioDot` setting can hold lost one. No field moves, so a reader of 1.12 reads it unchanged.
