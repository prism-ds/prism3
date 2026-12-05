---
engine: patch
---
In the plugin, the Animation styles table's header count now comes from the table's own rows (#4943). It counts the rows that carry an animation style, so it can't drift from what the table draws. The wording is unchanged: "32 animation styles in this file" over 35 rows, 3 of them style guide only.
