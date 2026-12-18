---
engine: patch
---
Apply Theme's and the paste's missing-font warning names only the faces a brand draws (#5526). Where a text style's cut has a `brand` twin (#5204), a brand's family with the base cut is still loaded but is no longer reported as a font the brand uses. Before this, a brand whose headings set italic was warned about its family's upright cut, which it never draws.
