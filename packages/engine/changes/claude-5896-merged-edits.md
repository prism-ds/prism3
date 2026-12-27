---
engine: patch
---
In the plugin, Update file no longer removes a variant you edited by hand when it merges that variant into another, as it does for Link's current-page variants and the retired sizes of Nav item and Page nav (#5896). The whole set is left as it is, and the check and the result name the variant. The same goes for an edit inside a nested component of either variant, for a variant Prism3 can't check, and for an edit made while the update runs. To merge it, choose Overwrite for that set; to keep it, move it out of the set first. No emitted artifact changes.
