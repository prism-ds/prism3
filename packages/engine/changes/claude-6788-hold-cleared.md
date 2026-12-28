---
engine: patch
---
In the Figma plugin, ticking a row in Updates now ends its hold for good. After you unticked everything, ticked Theme and ran Update file, the finished run put Theme back to "Held", so a later color change showed an empty queue. Theme, and any component you ticked, now follow what the file needs again. Rows you left unticked stay unticked. Theme also no longer shows as ticked straight after the run that wrote it.
