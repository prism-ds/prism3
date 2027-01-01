## (2026-12-31) — An added brand keeps its name as typed (#4472, Q-AM2 A)

One optional field, `customModes[].brandName`, held on each of a brand's modes and only when it says more than the short
name does. The engine accepts it and builds nothing from it, so the emission doesn't move. Studio shows it in Brands in
this file, the brand menu, the line under a per-mode setting and Update file; a brand Update file stops writing is named
from the file's saved copy, since the working brand no longer has it. An added design.md's `name` is kept the same way.

Mode labels ("Brightco Sons Light") still come from the mode's name: the decision named the list, the menu and Update
file. One earlier check said retyping a name in other capitals changes nothing; that is what Q-AM2 A changes.

Found in review. The list's name and Update file's line for a brand it stops writing now have page checks, since the Node
checks call the functions and not the page. A name's right-to-left controls are left out where it sits in a sentence, and a
`name` of only spaces adds nothing.

Q-AM3 is A (owner, 2026-12-31): one name, one brand. `brandLabel` decides it on every draw, so a saved file or a
`design.md` with two alike opens as it is and nothing stored is dropped: the hidden name comes back once it is free. The
main brand keeps its name, then the first added brand in the file. A rename to a shown name is refused with the line a
taken name already had, and Add a brand skips a number whose words another brand shows.

The main brand's name is refused too. Its field saves as it is typed, so a taken name is not written, and leaving the field
on one puts back the name from before the edit: refusing each keystroke would stop someone partway through "Brand Berlin"
(#6166 had held this for that reason). Two names read as one across capitals, spacing, invisible characters and the way a
letter is encoded. This settles #6166's case for a typed name. Where the added brand's short name's words are already shown too, it shows the short name
as Figma writes it (Q-AM4 A, owner, 2026-12-31). Where the main brand is named Northwind, that reads `northwind`, apart
from the main brand's name in capitals only.
