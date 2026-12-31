---
engine: patch
---
Plugin: with Keep, Update file leaves "expose properties" off on a nested part where somebody turned it off, such as the control in a Checkbox row or a field's label (#7025). Before, it named the edit and turned it back on. Overwrite still turns it on.
