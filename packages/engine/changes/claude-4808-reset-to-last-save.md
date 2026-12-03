---
engine: patch
---
Studio and plugin: Reset to last save, an icon button on the bar right of the brand switcher (Tabler's Restore), returns the levers to the last save (#4808), keeping the page and mode in view. In the plugin the last save is the last Apply Theme: Reset asks for the brand the file holds when it is chosen, not the one read when the plugin opened. On the web it is the last load or import. Reset acts at once, with one Undo and no confirm, and it is disabled, still in the tab order, while nothing differs from the last save. After a reset nothing is unsaved, so the leave prompt and the replace confirm stay quiet. A plugin file that holds no brand, or one this build cannot read, resets to the last load. No committed artifact moves.
