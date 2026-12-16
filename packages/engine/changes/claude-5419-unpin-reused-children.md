---
engine: patch
---
The anatomy readback now fails a child that its plan leaves in the flow but that the host holds out of it (#5419). `diffAnatomy` reports `layoutPositioning` on any child, never a root, whose plan declares none of `pin`, `atNextStart`, `absoluteInset`, `absoluteCenter`, `cornerInset` or `footPin` and that reads `ABSOLUTE`. Before, those fields were checked only where a plan declared them, so a reused icon left pinned after its brand moved the icons next to the label read back clean.
