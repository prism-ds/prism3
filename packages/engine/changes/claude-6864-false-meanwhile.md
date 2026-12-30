---
engine: patch
---
In the Figma plugin, Update file no longer leaves a set as "changed while the update was running" because of what the update itself did. Three things were read as somebody's edit: a width or height that a nested part takes from its own component, a nested variant's options put back in Prism3's order, and the fill of a layer that the update itself hides. The sets left this way then read as edited by hand. A change somebody makes during the run still leaves that variant as it is and names it.
