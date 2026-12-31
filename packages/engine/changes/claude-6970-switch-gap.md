---
engine: minor
---
Switch.Row keeps the space between its label and its switch when the row is at its own width: 8px at the small size and
12px at medium, at comfortable density, in both reading directions. The row drew none. Its gap is now the trailing padding
of the row's text column, and the row itself has no gap. An update adds the padding to a row already in a file and keeps
every layer. In a row set wider than its contents, the switch still sits at the trailing edge.

For people using the library: Switch.Row has space between the label and the switch.
