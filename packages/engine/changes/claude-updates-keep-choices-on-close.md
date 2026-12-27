---
engine: patch
---
In the Figma plugin, closing Updates no longer forgets what you ticked or unticked, or your Keep and Overwrite choices. They last until you close the plugin or load another brand (#6631). A Keep, Overwrite or Accept as baseline holds only for the hand edits it was chosen for: if they change in Figma, before or during a run, the choice is dropped and the set's row says so.
