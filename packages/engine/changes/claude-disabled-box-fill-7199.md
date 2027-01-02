---
engine: minor
---
A disabled Checkbox or Radio that isn't checked now looks disabled (#7199). The box takes `color.disabled.fill` when it is unchecked, and the radio's circle takes it at both values, as a disabled Text field does. Both keep their disabled border, and the radio's dot keeps its color. Before, only the border changed, and in Light and high contrast dark it was the same color as at rest. Checkbox row, Radio row, their groups and Choice tile show the same controls, so they follow. No token changes, and nothing changes at rest, hover, pressed, focus or error.

Reader summary:
- `checkbox-control`, `radio-control`: When disabled, the box and the circle fill gray, so one that is not checked no longer looks ready to use.
