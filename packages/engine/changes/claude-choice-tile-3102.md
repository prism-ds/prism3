---
engine: minor
---
Two new components (#3102): ChoiceTile, a radio or a checkbox drawn as a box you press anywhere, and ChoiceTile.Group, a question above equal columns of tiles. `selectionMode` on the group picks one or several, and `columns` is 2, 3 or 4. A tile has a label and an optional icon and description. Checked, it takes the selection tint and a 2px outline, and its radio or checkbox fills. In Figma that is 120 tile variants and 36 group variants, and no existing component changes. Two variant axis names are new, `selectionMode` and `columns`. No token name moves.
