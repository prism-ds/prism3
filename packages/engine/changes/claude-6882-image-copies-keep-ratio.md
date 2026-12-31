---
engine: patch
---
The cards in a Card row keep their 4:3 shape in Figma at any width (#6882). Each is an Image placed in the grid, and the builder took the Image's proportion lock off every copy it placed, so a card stayed 540px tall however wide its column was. A placed copy that takes its shape from its component now keeps the lock, in the plugin and in the pasted script. An update gives the lock back in a file built before this, and leaves a card somebody swapped in, or gave a height or a shape of its own, as it is.

Reader summary:
- `card-row`: The cards keep their 4:3 shape as the row gets wider or narrower. They were 540px tall at every width.
