---
engine: minor
---
Toast's message is the shared Title, nested (#2456): body, small, regular, on the inverse surface. It draws as it did, with the success check centered on the message's first line. In Figma the `message` property is gone from Toast's panel, and the text is edited on the Title's layer. The code prop is still `message`. Update file puts a Title in each variant of a Toast already in a file and keeps the other layers; if the file has no Title yet, it says to build Title first. Words typed on a placed toast are not carried over. Title is no longer unused, so its generation priority is 6, a part another component nests. No token name moves.

Reader summary:
- `toast`: The message is a nested Title. Edit it on the layer: the panel no longer has a message field. Nothing looks different.
