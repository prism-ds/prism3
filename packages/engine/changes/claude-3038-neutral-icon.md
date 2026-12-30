---
engine: minor
component-contract: breaking
---
A neutral Banner can show an icon (#3038, owner decision 2026-12-30): the info glyph, in the text color, off by default, in every Banner style. In Figma it is the `neutral icon` switch. In code, `icon` takes `true`, which shows it; the other tones show their glyph as before.

Reader summary:
- `banner`: A new neutral icon switch shows an info icon on the neutral tone. It is off by default.
