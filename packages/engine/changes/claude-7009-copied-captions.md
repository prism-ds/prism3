---
engine: patch
---
Figma plugin: Update file and Build no longer remove a canvas label or backdrop somebody copied, moved, retyped, resized or restyled (#7009). A copy keeps Prism3's hidden tag, and a redraw removed everything carrying it, on every page. Each label, backdrop and scrim now holds a record of how it was drawn, and a redraw removes only the ones that still match it.

For people using the library: captions and dark backdrops you copied from beside a component set stay when that set updates, and the result says how many were kept. Captions you drag all together, away from their set, are drawn beside it again.
