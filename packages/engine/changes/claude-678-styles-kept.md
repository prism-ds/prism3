---
engine: minor
---
Figma plugin: updating the theme keeps a text, color, effect or grid style somebody changed by hand, and the result names it (#678). It offers the same Keep mine and Use Prism3's as for variables. A description somebody wrote on a style stays too. An agent's `apply-theme` keeps both. Where Figma can't list a file's variables or styles, the update now writes nothing, since it can't tell what was edited.
