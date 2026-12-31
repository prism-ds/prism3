---
engine: patch
---
In the Figma plugin, a file with two brands keeps the spread of its shadows. Figma's desktop app drops a shadow's spread when its color or blur is linked to a variable, so the shadows from `sm` to `2xl` were left with none. Prism3 now sets it again after the link and reads it back. A file written before this shows Theme as due once, and Update file puts the spreads back without asking "The file may have changed". It still asks when someone changed a spread by hand. The paste scripts for agents do the same.
