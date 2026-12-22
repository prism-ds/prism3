---
engine: minor
---
Progress loses its Figma `label` switch, because a progress bar always shows its label in code (#5577). The text property it controlled, `↳ label text`, is now `label text`, at the top of the panel. Update file renames the property in place, so a placed bar keeps its words. A placed bar whose label was switched off shows its label again. With the label always there, the row above the track is never empty, and the value stays at its end. No prop moves in code.
