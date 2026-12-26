---
engine: patch
---
In the plugin, Update file no longer removes a variant you edited by hand when it merges that variant into another, as it does for the retired sizes of Dialog, Nav item and Page nav and for Link's current-page variants (#5896). The check counts the edit and names the variant. Unless you choose Overwrite, the variant moves out of the set and stays as its own component, with "(edited)" at the end of its name and its instances still on it. Where Prism3 can't tell whether a variant was edited, the whole set is left as it is and the check says so. No emitted artifact changes.
