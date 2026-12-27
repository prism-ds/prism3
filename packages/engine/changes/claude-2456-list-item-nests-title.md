---
engine: minor
---
List.Item's text is the shared Title, nested (#2456): body, regular, at the item's size. It draws as it did. In Figma the `label` property is gone from List.Item, and the nested Title shows its own properties in the item's panel instead: its text, size and weight. The code prop is still `children`. Update file puts a Title in each variant of a List.Item already in a file and keeps the other layers; if the file has no Title yet, it says to build Title first. Words typed on a placed item are not carried over. A usage panel holds List items, so every panel is drawn again once. No token name moves.

Reader summary:
- `list-item`: The text is a nested Title, whose text, size and weight show in the panel in place of the label field. Nothing looks different.
