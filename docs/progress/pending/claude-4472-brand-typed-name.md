## (2026-12-31) — An added brand keeps its name as typed (#4472, Q-AM2 A)

One optional field, `customModes[].brandName`, held on each of a brand's modes and only when it says more than the short
name does. The engine accepts it and builds nothing from it, so the emission doesn't move. Studio shows it in Brands in
this file, the brand menu, the line under a per-mode setting and Update file; a brand Update file stops writing is named
from the file's saved copy, since the working brand no longer has it. An added design.md's `name` is kept the same way.

Mode labels ("Brightco Sons Light") still come from the mode's name: the decision named the list, the menu and Update
file. One earlier check said retyping a name in other capitals changes nothing; that is what Q-AM2 A changes.

Found in review. The list's name and Update file's line for a brand it stops writing now have page checks, since the Node
checks call the functions and not the page. A name's right-to-left controls are left out where it sits in a sentence, and a
`name` of only spaces adds nothing. Two brands can still show one name, through a `design.md`'s `name` or a rename to
it: what to do then is Q-AM3, the owner's.
