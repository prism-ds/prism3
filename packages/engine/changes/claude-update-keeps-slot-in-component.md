---
engine: patch
---
In the plugin, when Update file adds a new frame and moves existing layers into it, the frame now goes into the component first and the layers move in after (#5047). Before, a native slot moved that way left its component for a moment and lost its link to the switch that shows it. The update wrote the link back at the end, so only an update that stopped part-way left the switch not working. No component is drawn differently, no emitted artifact changes, and no set is offered an update for this.
