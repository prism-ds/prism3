---
engine: minor
---
A new guaranteed role, `color.field.caret`, and its twin `color.inverse.field.caret` (#5564): the text insertion point. It holds the same value as `text.primary` in every brand and mode, an override on `text.primary` carries to it, and it is scoped for frame and shape fills in Figma, so a caret drawn as a filled bar can pick it. Its contract is its own: 7:1, and 15:1 in high contrast, on the ground the field's border is measured on. The carets of the text field, text area, search field, password field, card number field and code input cell bind it in place of `color.text.primary`. No color changes. `CONTRACT_VERSION` 18.1.0 → 18.2.0, two added paths.
