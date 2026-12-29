---
engine: minor
---
Tooltip's label and the step names in a vertical Steps now wrap in Figma (#6199). A tooltip's bubble is still as wide as a short label, and a long one wraps with the bubble at 240px, as in code. A vertical Steps is built 320px wide, where it was as wide as its longest name, and its steps fill it, so a long name wraps at whatever width the list is given. A list somebody already gave a width keeps it. Horizontal Steps are unchanged. In a component definition, a box that hugs one text may say `maxWidth`, and a `builtSize` width may be `'hug'`, which leaves that value's members as wide as their content.

Reader summary:
- `tooltip`: A long label wraps, with the bubble at most 240px wide. It ran on one line.
- `steps`, `step-item`: In a vertical list, a long step name wraps at the list's width. The list starts 320px wide.
