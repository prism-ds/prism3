---
engine: patch
---
In the Figma plugin, Update file no longer leaves Accordion as "changed while the update was running" when nobody touched it. When the update makes the arrow smaller, Figma changes a sizing setting on the frame around it, on a side that fills its row, where that setting has no effect. Prism3 took that for somebody's edit, during a run and at later checks. A frame somebody resizes, or sets to hug, still counts. Accordion variants marked as edited by hand for this reason alone lose the mark at the next check.
