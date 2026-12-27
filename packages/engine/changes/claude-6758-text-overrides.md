---
engine: patch
---
Figma plugin: Update file's check no longer fails when a usage sheet has a link in it (#6758). Figma lists what is set over a text style as plain strings, where its typings say objects, and the check now reads both. A bold or italic somebody set on a sheet is recognized again. If one set or one sheet can't be read, that set waits and the check names it with the reason, and the other sets are still checked and updated.
