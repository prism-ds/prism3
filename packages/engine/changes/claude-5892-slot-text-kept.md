---
engine: patch
---
In the plugin, Update file no longer loses the text of placed components it moves (#5892, #5893). When Figma refuses to fill a slot, write a Banner's body text or write a Nav item's label, the instance's content stays saved in the file, the result names it, and the next run tries again. A slot is filled with all of an instance's rows or left at its defaults. When an update didn't finish and someone has since changed the slot or the text by hand, their version stays, and the check and the result name what wasn't put back. No emitted artifact changes.
