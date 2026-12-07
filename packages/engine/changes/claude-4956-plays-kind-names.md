---
engine: patch
---
In the plugin, the Animation styles table now names each animation (Position, Scale, Opacity) from what Figma reads back on the entry, its type and its name key, and no longer prints Figma's internal ids in the Plays column (#4956). An animation it can't name reads "Unknown".
