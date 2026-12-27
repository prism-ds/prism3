---
engine: minor
---
Banner's title is the shared Title, nested (#2456): body, medium, bold. It draws as it did. In Figma the `↳ title text` property is gone from Banner's panel, and the text is edited on the Title's layer; the `title` switch stays where it was. The code prop is still `title`. Update file puts a Title in each variant of a Banner already in a file and keeps the other layers; if the file has no Title yet, it says to build Title first. Words typed on a placed banner are not carried over. If somebody edited the title of a banner shown on a usage or spec sheet, or on a copy of one, Banner waits as it is and the result names the sheet. No token name moves.

Reader summary:
- `banner`: The title is a nested Title. Edit it on the layer: the panel no longer has a title text field. Nothing looks different.
