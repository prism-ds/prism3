---
engine: patch
---
In the Figma plugin, "Strokes included in layout" turned on or off by hand on a variant now counts as a hand edit (#6921). An update put it back without saying so. The check now lists it, Keep holds it, and Overwrite puts Prism3's back. A size you turned off isn't removed while one of its variants has only this change. This works in files built before this version too. On a layer with a line on one side only, such as an underlined field, a change no update has kept yet is found only while Prism3's own drawing of the variant hasn't changed. An update also turns the setting off on Badges from before their border stopped taking space, where it had stayed on.
