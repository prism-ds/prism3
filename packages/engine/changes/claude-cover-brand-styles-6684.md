---
engine: patch
---
In the Figma plugin, the library cover and "About this library" are set in the brand's own text styles. The cover's name takes the display style nearest 128 px, its subtitle the title style nearest 40 px and its version the body style nearest 28 px. The panel beside it takes the nearest title and body styles. A file without such a style takes the brand's font by its variables, and Inter only where that font isn't there. A name too long for the first size takes the next smaller display size it fits. A cover changed by hand stays as it is, apart from its version text. No emitted artifact changes.
