---
engine: patch
---
In the Figma plugin, an update keeps your edit on a layer that a new version renames, or on a layer inside it (#6652). The check counted the edit and the result said it was kept, but the update drew over it. The next check now lists it under the layer's new name, and the result says which of Prism3's changes it holds back. Overwrite still puts Prism3's own back.
