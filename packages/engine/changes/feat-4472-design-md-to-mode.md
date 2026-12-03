---
engine: patch
---
A second brand's design.md can be added to a file as modes (#4472). `addBrandAsModes` turns it into one custom mode per appearance: its primary and same-named colors swapped in, and its radius, density, motion, shadow, font families, weights, heading sizes, surfaces, overrides and anchors carried over. Every field the modes can't hold comes back named, with the value the file kept, including a field the file sets that the design.md leaves at the default. Nothing calls it yet, and no output changes.
