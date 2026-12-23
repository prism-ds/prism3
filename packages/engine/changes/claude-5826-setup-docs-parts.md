---
engine: patch
---
In the Figma plugin, Set up file no longer builds the parts only Docs uses. The style-guide cells are built by the first run that draws a style guide, and the usage panels' and specs' template by the first run that draws one of those, so a file that never asks for them never gets them. Update file stops listing those parts as missing in a file that doesn't use them. A file that already has them keeps them.
