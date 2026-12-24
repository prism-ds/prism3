---
engine: patch
---
Building a component asks Figma for each font once, where every text of every variant asked again. The components are
built as before, and a font that isn't installed is still reported for each text that needs it.
