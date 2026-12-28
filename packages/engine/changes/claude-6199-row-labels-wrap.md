---
engine: minor
---
A long label in a Checkbox or Radio group now wraps in Figma (#6199). The group sets the layers inside its rows to fill, so a label and its helper text wrap at the width the group has, wider or narrower than 320, and the group grows with them. A row placed alone is still as wide as its label. A group already on a page takes this from the updated component and keeps its words and widths. In a component definition, a nested part may say `nestFill`: the layers inside it, down to its texts, fill the width its host gives it.

Reader summary:
- `checkbox-group`, `radio-group`: A long label or helper text wraps at the group's width. It ran past the edge.
