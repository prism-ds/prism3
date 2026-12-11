---
engine: minor
---
A file with a second brand gets a brand layer in its Figma emission (#4472, phase 5, docs/47 §2.16 to §2.18 and §4). The added brand's own modes leave every collection, and a `brand` collection holds one mode per brand, the file's own first, each named after its brand. In `color`, light and dark alias `<root>/brand/<appearance>/color/…`; high contrast is unchanged. Every `core/font/family/*` aliases its `brand` twin, and a font, radius or motion row aliases one where a brand's value differs. Every `brand` variable is hidden from publishing, with no scopes and no code syntax. A file with one brand emits exactly what it did. `CONTRACT_VERSION` is unchanged: no token name moves, and `brand` is a Figma layer, never a token.
