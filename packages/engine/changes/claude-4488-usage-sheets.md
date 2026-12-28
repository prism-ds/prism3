---
engine: minor
---
In a Figma file with an added brand, a component's usage panel shows its Light and Dark examples again, each checked against that mode's own background (#4488, #6523). The added brand's hidden colors were read in their place, so the panel had neither. The next Update file redraws those panels.

The drawing of a component's usage as two sheets, Overview and Guidance, from the shared Docs parts (#4488, PR 6 part 1). Nothing draws with it yet, so usage panels are otherwise drawn, checked and kept as before.
