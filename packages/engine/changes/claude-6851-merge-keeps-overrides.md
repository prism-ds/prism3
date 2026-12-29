---
engine: patch
---
Figma plugin: where Update file merges a variant into another of its set, everything set on a placed instance goes with it (#6851): Dialog's small and large, Link's current page, and the small Nav item and Page nav. Colors, prototype links, nested swaps and the like are written back where Figma dropped them. Text settings and slot content are compared after the swap. Each instance with something set on it is tried on a copy first. If one can't keep all of it, its set waits, nothing in the set is written, and the result names the instance. A width that hugs or fills is no longer fixed by the merge.
