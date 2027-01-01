---
engine: patch
---
Plugin: an annotation, an export setting or "Ready for dev" on a layer Update file would remove, or build again as another kind of layer, now counts as a hand edit (#7100). The check names the layer, and Keep leaves its variant as it is. Before, the layer went and took the mark with it, and nothing was listed. Overwrite still removes it.
