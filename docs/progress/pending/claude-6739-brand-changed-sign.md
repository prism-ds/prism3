## (2027-01-01) — An open panel says when the file's brand changed (#6739, #6720)

**What changed.** While a panel is open, the host looks at the saved brand every 3 seconds (`apps/plugin/src/brand-watch.ts`) and tells the panel when it is no longer the one that window knows. The panel shows one line under the top bar with "Load the file's brand". A press reads the brand as Reset does; with unsaved edits it goes through the replace question first.

**What a diff cannot show.** A look reads one string of shared data on the document root and parses it only when it differs from the last one, so its cost doesn't grow with the file. A `documentchange` listener was not used: under dynamic pages it needs every page loaded first. What a window knows is kept apart from `fileSeen`, the write guard's record, which is deliberately left behind after an agent writes beside unsaved edits; using it here would have said an agent in the same window had changed the file.

It covers a person's undo or redo of a Theme write (#6720), since that puts the saved brand back. An undo of a write that moves no brand, such as a component update, is still not seen.
