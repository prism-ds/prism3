---
engine: patch
---
In the plugin, an Update file run that changed only set descriptions now has a headline that counts the sets it wrote, such as "✓ 3 sets updated" (#4938). It no longer reads "already up to date". The wording is the one the panel already shows for the same run. A run that writes nothing still reads "already up to date", and so does a run that only keeps a description someone edited by hand.
