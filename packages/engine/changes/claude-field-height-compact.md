---
engine: minor
---
A medium field is as tall as the medium button beside it at every density (#5976). At compact density the medium text, password, search and card number fields and Select go from 44px to 36px. At comfortable and spacious they already matched, 44 and 56px, and a one-line field looks the same. In code a medium field keeps a tap area at least 44px tall at every density, `size.md.min-height`: where the box is drawn 36px, the input is that tall, transparent and centered on the box. Medium's top and bottom padding goes from `space.100` to `space.075`, so one line fits at compact, and a Select whose value wraps is 4px shorter. In a Figma file, Update file moves the built fields, and placed fields follow. Small and large fields don't change, and no token name or value moves.

Reader summary:
- `text-field`, `password-field`, `search-field`, `card-number-field`, `select`: At compact density, medium is 36px tall, the same as a medium button, down from 44px.
