---
engine: patch
---
In the plugin, Update file now notices every kind of hand edit on "About this library" before it redraws it (#5899). A link, an underline or strikethrough, letter case, spacing, alignment, a list, a Dev Mode annotation, a prototype link, rotation, dashes or clipping keeps your copy as "About this library (edited)", as a changed word already did. That includes frames drawn by earlier versions. A locked frame stays locked. No emitted artifact changes.
