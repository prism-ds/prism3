---
engine: patch
---
A second brand's design.md can be added to a file as modes (#4472). `addBrandAsModes` turns it into one custom mode per appearance: its primary and same-named colors swapped in, and its radius, density, motion, shadow, font families, weights, heading sizes and surfaces carried over. Every field the modes can't hold comes back named, with the value the file kept. Nothing calls it yet, and no output changes.
