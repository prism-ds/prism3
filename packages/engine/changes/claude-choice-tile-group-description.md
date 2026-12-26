---
engine: minor
component-contract: additive
---
ChoiceTile.Group gains an optional `description` under the question, for a detail that applies to every tile, as Radio.Group and Checkbox.Group have (#6509). It is one type step smaller than the question (12px under a 12 or 14px question, 14px under 16), in the secondary text color. It sits 8px below the question, and 16px above the tiles. In Figma it is off by default, with a switch and a text property, and the group stays at 48 variants. A screen reader reads the question, the description, the error, then the tile. In existing files Update adds a hidden layer to each variant, and nothing already in the group moves. No token name moves.

Reader summary:
- `choice-tile-group`: An optional description can show under the question. It is off by default.
