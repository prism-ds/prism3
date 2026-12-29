---
engine: patch
---
In the Figma plugin, a file last themed before Prism3 stamped its files no longer asks "The file may have changed" because it holds a Prism3 shadow. Figma lets a drop shadow show behind its layer when nothing says otherwise, and Prism3 expected that setting off. A shadow where someone turned it off by hand now asks.
