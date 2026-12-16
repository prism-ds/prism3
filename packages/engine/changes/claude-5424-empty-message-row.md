---
engine: minor
---
Textarea in the design file no longer keeps an empty 24px band under the box when the message and the character count are both off: the field now ends at the box's bottom edge. The message and the counter sit directly under the box, each with its own switch, and the counter still trails at the field's end edge. With both on, the counter sits under the message in Figma; in code the two still share one row (#5424).
