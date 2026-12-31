---
engine: patch
---
Figma plugin and paste: Theme finishes on the first press when a text layer set by hand follows a font variable in a face no text style uses (#6937). Figma refused the font until that face was loaded, so Prism3 now loads the one Figma names and goes on. A face that isn't installed is still reported, now with its whole name.
