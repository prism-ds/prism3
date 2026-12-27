---
engine: minor
component-contract: breaking
---
Helper text has one name (#4204, owner decision 2026-12-27). The `description` prop is `helpText` on Checkbox.Row, Radio.Row, Switch.Row, Checkbox.Group, Radio.Group, ChoiceTile and ChoiceTile.Group, as it already was on the fields. In Figma, the `description` switch is `help` and `↳ description text` is `↳ help text`. An update renames both in place, so a placed copy keeps its switch and its words. Their token keys are `help-text.*`. Dialog and Menu.Item keep `description`, which means something else there.

Reader summary:
- `checkbox-row`, `radio-row`, `switch-row`: Helper text is named `help` in Figma and `helpText` in code. It was `description`.
- `checkbox-group`, `radio-group`: Helper text is named `help` in Figma and `helpText` in code. It was `description`.
- `choice-tile`, `choice-tile-group`: Helper text is named `help` in Figma and `helpText` in code. It was `description`.
