---
engine: patch
---
In the plugin, Update file keeps a component property a designer added to a Prism3 set, with its values on every instance (#5895). Each build and update now records which properties Prism3 made, and an update removes only those, or ones Prism3's own list of renames and removals names. The check and the result name each property kept and each one removed. A set built before the record keeps any property Prism3 can't place. A set that has a property under a name Prism3 needs, of another type and not known to be Prism3's, is refused with that name rather than losing it. No emitted artifact changes.
