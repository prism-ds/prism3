---
engine: patch
---
In the Figma plugin, Update file lists every change a run will pass on to files that use the library, before it starts. Changes on a component set that waits for Theme were left out, so an update could make more of them than the button counted. If the check after Theme still finds a breaking change that wasn't listed, that set is left as it is, the result says why, and the Queue lists it again.
