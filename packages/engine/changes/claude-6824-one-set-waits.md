---
engine: patch
---
In the plugin, a set that can't be updated no longer stops Update file for the rest (#6824). A set somebody added a variant property to waits by itself, any set that depends on it waits with a line saying which one and why, and everything else is updated in the same run, the steps after the update included. "It changed in the file since the check" is said only of a set that did change, and only that set and what waits for it are left, on the page they are on. A set that nests a component the file still holds under an earlier name waits until that one can be updated, and says so, rather than being updated around it. Every reason the plugin gives for leaving a set now has its own words in Studio. No emitted artifact changes.
