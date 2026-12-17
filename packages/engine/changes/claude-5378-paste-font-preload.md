---
engine: patch
---
The paste's write steps now load the same extra faces as Apply Theme (#5378). The brand twins' steps load each `brand` twin's family with its styles' cuts (#4472). The font step loads each mode's own family of a bound family row, with that mode's own cut (#5376, #5385). Before this, a paste over bound text styles could have a family write refused for an unloaded face, which Apply Theme avoids. Only those steps carry the faces, and only when there are any, so every other script is unchanged and no artifact moves.
