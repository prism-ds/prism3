---
engine: minor
component-contract: additive
---
Two new components (#3102): ChoiceTile, a radio or a checkbox drawn as a box you press anywhere, and ChoiceTile.Group, a question above equal columns of tiles. `selectionMode` on the group picks one or several, and `columns` is 1, 2, 3 or 4, and one column stacks the tiles at every width. A tile has a label and an optional icon and description. Checked, it takes the selection tint and a 2px outline, and its radio or checkbox fills. While a tile is pressed, its radio or checkbox keeps its hover color, so its outline stays at least 3:1 on the pressed fill. In Figma that is 120 tile variants and 48 group variants, and no existing component changes. Two variant axis names are new, `selectionMode` and `columns`. No token name moves.
