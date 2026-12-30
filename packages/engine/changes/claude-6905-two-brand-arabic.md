---
engine: patch
---
In the Figma plugin, a file with Arabic type that was last themed before Prism3 stamped its files no longer asks "The file may have changed" when nobody changed it. Figma gives a line height or letter spacing linked to a variable in pixels, and Prism3 compared it with a percentage. It still asks when someone takes a text style off its variable, links it to another, or changes the variable. It also asks now, in any brand, when a style was linked by hand to a variable of the same name in another collection, which Update file used to put back without asking.
