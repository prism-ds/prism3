---
engine: patch
---
`matchValue` and `matchPlaces` (`@prism3/engine`, #5563) say which Prism3 role a value found in a design should be: exact matches, near ones within ΔE 5 or 4 px, and the ones where several roles share a value, compared in the layer's own mode and brand. They only propose. The limits and how a shared value is settled are `MATCH_SETTINGS`. No screen uses them yet and no token changes.
