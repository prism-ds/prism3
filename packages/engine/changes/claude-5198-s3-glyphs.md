---
engine: patch
---
Each component definition now carries its Queue tile, `tileGlyph`: the hand-drawn monochrome glyph the plugin's Updates drawer draws beside the component's name. The drawings are the owner's, approved on 2026-12-14, one per component, plus the drawer's Theme, Usage panels and Style guides rows. Nothing in the emitted tokens, the component docs or the Figma build moves. A new gate, `lint-tile-glyphs.ts`, fails by name when a definition has no tile or a drawing moves from the approved one.
