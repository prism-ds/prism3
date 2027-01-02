---
engine: minor
---
The report on a brand added to a file lists only what its design.md set. Each `dropped` entry of `addBrandAsModes` and `addBrand`
that the design.md says nothing of is marked `unset`, and `droppedSet` leaves those out. Studio, `theme_brand` and `export_theme`
list what is left. A button or link color is listed even when the design.md names none, where the brand's own primary isn't
what the mode draws from. `generated` is new beside `modes`: the high-contrast modes made for the brand. Nothing the engine
generates changes.
