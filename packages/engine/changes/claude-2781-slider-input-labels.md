---
engine: minor
---
A range Slider's two inputs read "Minimum" and "Maximum" in Figma, as they do in code (#2781). Both read "Label" before. A single value's input still reads "Label".

In a component definition, a key in `overrides.texts` can name a part of the nested component and then that part's own text: `label/label` on a nested Text field is the label's words. Each step is checked when the plan is made. The plugin and the pasted script both write it.

In the plugin, an update changes the labels on an existing Slider in place. Words typed over a label in the Slider set are read as a hand edit and kept. Words typed on a placed slider stay, and any that Figma won't keep are named.

Reader summary:
- `slider`: On a range, the two inputs are labeled "Minimum" and "Maximum" instead of "Label".
