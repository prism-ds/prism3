---
engine: patch
---
In the Figma plugin, restoring a version from Figma's version history while Prism3 is open no longer makes the next Update file ask "The file may have changed" or "The file's brand changed" when nobody changed the theme. A version from before Prism3 stamped its files is compared with the record of values its last Theme left, as it already was when Prism3 opened on it. A saved brand whose older value Prism3 moves as it reads it counts as the same brand. It still asks if a value or a style was changed by hand, or if the version holds another brand than the one on screen.
