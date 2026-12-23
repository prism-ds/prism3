---
engine: patch
---
In the Figma plugin, a component's usage panel is no longer removed before its replacement is ready. If a layer is in the way, or Figma refuses part of the draw, the panel you had stays where it was and the run says so. A refused draw also leaves nothing half-drawn on the page. Update file goes on listing the component until its new panel is drawn.
