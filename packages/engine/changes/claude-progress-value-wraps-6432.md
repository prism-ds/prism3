---
engine: minor
---
A long Progress value wraps in Figma, as it does in code (#6432). It takes up to half the row (176px of the bar's 360, 156px beside a ring). On a bar each line ends at the end edge and the label keeps the other half. Beside a ring the lines start beside the ring. "100%" at complete follows the same rule. Before, a long value ran past the edge of a narrow bar.

In a component definition, a text part takes `wrap: 'half'`, which hugs its words up to half its row, and `textAlign: 'end'`, which keeps the lines of a text that wraps at the end edge. Each is refused by name where it means nothing. A right-to-left plan turns the side.

Popover's right-to-left note says the close button stays at the end edge, which is the left (#6703). Nothing Popover draws changed.

In the plugin, an update changes Progress in place. A value aligned or given a max width by hand in the set is read as a hand edit and kept.

Reader summary:
- `progress`: A long value wraps at half the row. On a bar it ends at the end edge and the label keeps the other half; beside a ring it starts beside the ring.
