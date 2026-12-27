---
engine: patch
---
In the plugin, Update file no longer takes its own change for a hand edit when a component loses a text property (#6660). It used to leave every affected variant, say each changed while the update was running, and list the text as edited by hand the next time. Where the text itself was being replaced, it then turned the set's updates off. Now one run finishes, and a variant left for a real edit lists that edit alone. Words somebody types on the text while the update runs are still kept and named. No set is redrawn for this, and no emitted artifact changes.
