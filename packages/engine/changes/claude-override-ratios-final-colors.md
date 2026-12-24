---
engine: minor
---
A color you set yourself is now always measured against the colors that ship (#6098). If a brief set a label's color before the color of the fill under it, the label was measured on the old fill, so a pair at 1.47:1 could be counted as a 3.72:1 pass, and the build ended clean. The order of the settings no longer matters, and such a pair is reported as failed. A brand whose second surface is plain white or black is also measured on that surface, not on the page (#6104): some of its colors were reported as failing when they pass, and a link color you picked could move a step when it didn't need to. No example brand's output changes, and no token name moves.
