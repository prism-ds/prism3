---
engine: minor
---
Slider's header has no empty band and keeps its value at the end (#5441, owner decision of 2026-12-16). In Figma, one `header` variant axis (`both | label | value | none`) replaces the `label` and `value` switches, as Textarea's `footer` did (#5424): `none` builds no header row, so nothing is left above the track, and the row justifies to the end, so with the label off the value stays at the end edge. Slider builds 120 members. `header` is a new name in the axis vocabulary. Code is unchanged: `hideLabel` and `showValue` stay the API. Component contract 5.3.0 (MINOR). Placed sliders with the label or the value switched off show `header: both` after the update until a designer picks a value.
