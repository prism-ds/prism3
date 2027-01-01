---
engine: patch
---
Plugin: applying a theme no longer hides a size or color somebody set by hand and accepted in an older version of Prism3 (#7042). If the theme gave the variable that same value, the next check left the edit out, and the next update linked the layer to the variable again. Theme now records those edits first, so they stay listed and kept.
