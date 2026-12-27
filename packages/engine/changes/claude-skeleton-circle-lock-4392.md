---
engine: minor
---
Skeleton's circle is locked 1:1 in Figma (#4392). Resize it, or a copy of it, and it stays a circle, so the note to hold Shift while resizing is gone. Text and rect resize freely, as before, and nothing looks different.

In a component definition, `builtSize.lock` names the variants that keep the proportion they are built at. Skeleton uses it for its circle.

In the plugin, a Skeleton somebody resized in its own set keeps that size through an update, and is listed with the other hand edits. Before, the update put it back and didn't say so. A resized circle that is kept isn't locked: choose Overwrite to take Prism3's size and its lock. Other components' sets still go back to the size Prism3 builds (#6294).

Reader summary:
- `skeleton`: The circle stays a circle when you resize it. A Skeleton resized in its set keeps its size through an update.
