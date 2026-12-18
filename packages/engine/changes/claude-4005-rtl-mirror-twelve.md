---
engine: minor
---
Twelve components now state their right-to-left behavior in the contract. Field label, field message, text field, textarea, checkbox group, radio group, switch control, select, badge, tag group, list and menu each declare `mirror` on the parts that reverse, flip or hold, and the ones that lacked a right-to-left note now carry one. The docs and the machine-readable component data gain an "In RTL" note for each. Nothing in a Figma member changes. A gate fails by name when a def's right-to-left note and its `mirror` fields disagree, and when a def with a row of parts states neither.
