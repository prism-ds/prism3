---
engine: minor
---
Checkbox.Group no longer tells a developer to put `aria-required` and `aria-invalid` on the group. Its role is `group`, which supports neither, so a screen reader may never say the set is required. A required group now adds "required" to its accessible name, such as "Notification preferences, required", as Slider does, and an error is read from the message in the group's `aria-describedby`. FieldLabel and the checkbox control say the same. Radio.Group is unchanged: `radiogroup` supports both. No prop, token or drawing changes.
