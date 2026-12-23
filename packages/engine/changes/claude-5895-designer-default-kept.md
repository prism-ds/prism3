---
engine: patch
---
In the plugin, Update file leaves the default of a component property a designer made in place of one of Prism3's, under the same name and type (#5895). The check and the result name the property as kept. This holds on a set whose record says which properties Prism3 made. On a copy, or a set with no record, the default is still set back to Prism3's. No emitted artifact changes.
