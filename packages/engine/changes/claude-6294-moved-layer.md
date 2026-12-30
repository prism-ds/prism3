---
engine: patch
---
In the plugin, a layer somebody moved or resized inside a variant is listed as a hand edit, and Update file keeps it unless **Overwrite** is chosen. Before, the update put it back and didn't say so. It covers the layers Prism3 places itself: focus rings, spinners, badges, pinned icons and bars. A spinner, pinned icon or bar counts from about four pixels, since a theme change can shift those by a few on its own. A variant is covered from the first time this version builds or updates it, so a layer moved in one before that is still put back once.
