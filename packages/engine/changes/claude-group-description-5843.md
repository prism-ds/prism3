---
engine: minor
---
Checkbox.Group and Radio.Group gain an optional `description` under the label, for a detail that applies to every option. It is one type step smaller than the label (12px under a 12 or 14px label, 14px under 16), in the secondary text color, 4px below the label, and adds 8px before the options while it shows. In Figma it is off by default, with a switch and a text property on each group. A screen reader reads the label, the description, the error, then the option. Field label does not change, so no other field gains the switch. In existing files Update adds a hidden layer to each of the six variants, and placed groups look the same. No token name moves. The component contract moves to 8.3.0.
