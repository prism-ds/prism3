---
engine: patch
---
In the plugin, when Update file adds a new frame and moves existing layers into it, the frame now goes into the component first and the layers move in after (#5047). Before, a native slot moved that way sat outside its component for a moment, where Figma reads its property reference as empty. The slot kept its layer id either way. No component is drawn differently, no emitted artifact changes, and no set is offered an update for this.
