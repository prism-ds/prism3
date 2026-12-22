---
engine: patch
---
Plugin, Update file: a paint set on a nested instance and bound to a variable with transparency no longer
reads as a hand edit after a theme change moves that transparency (#4558). No component draws such a paint
today. Binding that paint to another variable still reads as a hand edit.
