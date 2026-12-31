---
engine: patch
---
Figma plugin: updating a file whose Nav items still nest a Link keeps what was set by hand on a placed one (#6917). A color, effect, opacity or prototype link set on its label goes to the new label. Anything else set inside the old Link, such as a text size, is named in the check and in the result. A Nav item inside your own component keeps its typed label too, and placed copies of that component go on following it. A set drawn on one that waits, such as Page nav on Nav item, now waits with it and says so. A prototype link on a placed copy no longer makes its whole set wait.
