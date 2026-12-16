---
engine: minor
---
Textarea in the design file has one Footer property, `none`, `message`, `count` or `both`, in place of its message and character-count switches. Each value is drawn exactly, so the field ends at the box's bottom edge with no empty band when nothing shows, and with both shown the message sits at the start and the count at the end of one line under the box, as in code (#5424).
