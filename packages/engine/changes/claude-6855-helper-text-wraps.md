---
engine: minor
---
Helper text in a Checkbox or Radio group now wraps in Figma (#6855). It was meant to since the last change to these groups, but Figma doesn't lay out a hidden layer, so the helper text, which is off by default, stayed at a fixed width. The group now shows it, sets it to fill, and hides it again. A file updated in between is mended by its next update, which also lets the helper text grow taller again.

Reader summary:
- `checkbox-group`, `radio-group`: Helper text wraps at the group's width when you turn it on.
