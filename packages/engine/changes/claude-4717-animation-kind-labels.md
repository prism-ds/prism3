---
engine: patch
---
In the plugin, the Animation styles table's Plays cells now name each Figma animation plainly: Position, Scale, Rotation, Size, Opacity, Path or Text stagger (#4717). Figma gives each animation's name as an internal key, such as `motion.preset_name.opacity`, and the table printed that key. An animation not on the list shows its Figma id.
