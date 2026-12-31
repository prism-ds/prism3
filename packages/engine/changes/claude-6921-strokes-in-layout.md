---
engine: patch
---
In the Figma plugin, "Strokes included in layout" turned on or off by hand on a variant now counts as a hand edit (#6921). An update put it back without saying so. The check now lists it, Keep holds it, and Overwrite puts Prism3's back. A size you turned off isn't removed while one of its variants has only this change. This works in files built before this version too.
