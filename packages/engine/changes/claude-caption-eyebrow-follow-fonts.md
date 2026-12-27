---
engine: minor
---
When a brand doesn't name them, captions take its body font and eyebrows take its label font. Helper text and error messages are captions, so an error under a field now matches the field.

- They took Inter before, whatever the brand's other fonts were. A brand that names `body` or `label` and leaves out `caption` or `eyebrow` changes its look: in Figma, those text styles show as due at the next Update file.
- A brand that names `caption` and `eyebrow` doesn't change, and neither does one that names no `body` or `label` font. To keep Inter, name it: `caption: Inter`, `eyebrow: Inter`.
- In a mode or a second brand with its own body or label font, they follow that one.
- Where the font lacks a weight the text style needs, the style uses the nearest weight it has, and the notes say so.
- Studio's Type page says which font each one follows, and Auto returns to it.
