---
engine: minor
---
The plugin draws the semantic colors on three 2200px sheets, Color, Interactive color and Inverse color, in place of their style guide tables: the brand's own page color, short names, Light and Dark, and each value with its palette step and contrast. Update file lists a file's earlier color tables as due and changes nothing until it runs; it then replaces the ones nobody changed and keeps the others in an Earlier docs frame that Clean up offers to remove. `STYLE_GUIDE_GROUPS` gains `interactive-colors` and `earlier`, `semantic-colors` and `inverse-colors` are titled Color and Inverse color, and a group's `under` is gone. `styleGuideGroupOf` takes `interactive`.
