---
engine: minor
---
List.Item's icon stays inside its item in Figma (#6200). At large, a 32px icon sat in a marker column 27px tall and stood out of the item above and below. An icon's column is now as tall as its icon, and where the icon is taller than a line the text starts lower, so the icon is still centered on the first line. An icon item at large is 32px tall with one line of text, up from 27px; every other size and type measures as before. In Figma the text sits in a new `textCell` layer. The first-line pair (`firstLine`) may now share its glyph's cell with a part no variant draws beside the glyph, and a variant that draws that other part carries no pair. Updating a file changes the variants in place and keeps every layer's id and typed text; a variant whose text layer was edited by hand is left as it is and named. No prop, Figma property, variant or token moves.

Reader summary:
- `list-item`: A large icon stays inside its item, which is 32px tall with one line of text, up from 27px.
