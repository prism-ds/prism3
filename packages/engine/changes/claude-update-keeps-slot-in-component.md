---
engine: patch
---
In the plugin, Update file no longer takes a component's native slot out of the component while it rearranges it (#5047). When an update adds a new frame and moves existing layers into it, the frame now goes into the component first and the layers move in after. Before, the frame was filled while it sat outside the component, and a slot moved that way came back with a new layer id. No component is drawn differently, no emitted artifact changes, and no set is offered an update for this.
