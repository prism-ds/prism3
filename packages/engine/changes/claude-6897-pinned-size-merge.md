---
engine: patch
---
In the Figma plugin, where Update file merges a variant into another, it now notices a width or height somebody set on a layer inside a nested component when that layer is pinned to both sides or scales with what holds it. The set waits and the check names the variant. Before, that size went with the variant and nothing said so. A layer that only followed what holds it still doesn't hold the set.
