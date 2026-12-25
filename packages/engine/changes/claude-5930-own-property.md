---
engine: patch
---
In the plugin, a build or an update no longer takes over or deletes a component property somebody added under the same name as one of Prism3's (#5930). Prism3's is the one the set's record names or, on a set from before that record, the one Prism3's own layers use. A second slot property that Prism3's layers don't use stays, and the check names it as kept. Slot properties an unfinished run left are still merged into one. No set is redrawn for this, and no emitted artifact changes.
