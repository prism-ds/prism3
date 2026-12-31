---
engine: patch
---
In a component definition, `hostInk` is a map from what is inside a nested component to one of the host's own paint slots: `text` for its words, `icon` for its glyphs, `ring` for its focus ring (#3038). It was one slot, `'icon'` or `'label'`. Banner, Counter and Number input use the new form and draw exactly as before. A color for something the nested member does not draw at rest, such as a focus ring or a spinner, is carried in the plan as `nestCodeInk`, a rule for code that is never written to a Figma file. The validator names an empty map, an unknown key, a slot the host does not bind and a color for something the nested component never draws.
