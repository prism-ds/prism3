---
engine: patch
---
The file facts scan can pause and stop inside one very large layer: `scanFactsPart` takes a `tick`, offered at every layer (#5563). `scopePages` no longer reads the whole of a chosen top-level frame to find it. A scan that runs to its end returns the same report as before. `@prism3/engine/figma` also exports the scan's own readers (`boundIn`, `colorHex`, `effectOf`, `letterSpacingOf`, `lineHeightOf`, `nameRole`), so a second scan reads a layer the same way.
