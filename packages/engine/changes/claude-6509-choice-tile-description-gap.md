---
engine: minor
---
ChoiceTile.Group's optional description sits 4px below the question, down from 8px, as on Radio.Group and Checkbox.Group (#6509). It keeps 16px above the tiles, at every size. With the description off, the group is drawn as before. In existing files Update changes only the hidden description box: it gains an empty layer, `descriptionLift`, that the text overlaps. The group's own gap and padding don't change, so a placed group keeps its layout and any spacing set by hand. A component definition can now say that a box's children overlap, with `overlap`. No token, prop or Figma property name moves.

Reader summary:
- `choice-tile-group`: An optional description can show 4px under the question. It is off by default.
