---
engine: minor
---
A component definition can center a glyph on the first line of a nested component's text, and on a heading that sits at
the top of a column (#2456). `firstLine` took only a text part of its own, in a cell directly in the row. Its `text` can
now be a nested component that holds one text, and its `textCell` can be the first child of a column in the row, so the
space above a heading hides with the heading. The definition check refuses a column that adds its own padding and a
nested component whose padding is overridden. No existing component changes how it is drawn. An update does not mark any
set out of date for it.
