## (2027-01-01) — Headings and Body lead Type, and the menu for each text type folds (#5484)

Q-CT6, the first slice. Type opens on **Fonts**: a Headings row and a Body row, each a specimen beside a
type-to-search name field. The seven menus keep their title and their place in the page, closed.

- **What a row sets** is the drawing's split: Headings is Display, Title and Eyebrow; Body is Body, Label and
  Caption. A type that has no font of its own and follows a type in the other row is listed and set there, so
  writing Headings does not end an eyebrow's following of Label. A type following another in its own row is
  left following.
- **Mixed** when a row's types differ. Prism3's example reads Mixed for Headings: its eyebrow is set in the
  body face.
- **A missing code font is marked on the closed line**, since no row covers code and its warning is inside.
  Holding the menus open instead was tried first: whether a font is installed differs by machine, so CI had
  them open and they closed under the test when code was turned off.
- **Not in this change:** the list of this computer's fonts on the web (Q-CT27 A), and moving the typeface
  library and "Set every text type to" into the list, as the drawing has them.
- **Draft words:** "Fonts", "Headings", "Body", "Mixed".
- **Size:** Studio's script grows 341 B gzip and the chrome CSS 220 B. Both were already over their warning
  sizes. Nothing is taken out.
- **Pictures:** `docs/superpowers/notes/5484-headings-body/`.
- **After review:** a search shows the rows it counts and finds the families group by its own words again; Tab
  from Headings then typing gives Body what was typed (the redraw put the caret at the end, and "InterRoboto"
  was saved); a name that differs only in case takes Figma's spelling; an emptied field says the brand's font
  again; each field is described by the types it sets and by its warning, which names the font on a Mixed row.
  Not changed: a partial name still commits on Tab or blur, which is the owner's call.
- **A half-typed name (owner, 2026-01-01: A).** In the plugin, leaving Headings or Body saves only a name Figma
  has, in its spelling; anything else stays in the field, marked "Not in this Figma", until Enter saves it or
  Escape drops it. A name picked from the list saves. With no font list yet nothing can be checked, so the
  field says "Not saved" and does not call the font missing. The web saves what is typed. New words are DRAFT.
- **CI without JetBrains Mono** needed two more fixes: the closed line's mark is the warning icon alone, so the title row stays one line from 320 up, and the
  smoke sweep opens Type's folds as it does Color's.
- **Where a typed name is decided (after the delta review).** The draft, its mark and the live region live
  outside the drawn page, and `settleFont` alone saves, keeps or drops a name. Only Tab, Enter, a pick and a
  press away call it. A field's `change` no longer does: removing a focused field fires it, so a redraw saved
  a half-typed name, Enter saved a name and then said it was not saved, and a page change lost a marked one. A
  press away is settled after the release, so the click it belongs to still lands. `5484-fonts` runs a table of
  every way out. The plugin closing runs none of these, so nothing is saved by it.
- **A typed name belongs to one brand (second delta review).** Starting, loading, resetting or undoing replaces
  the working brand, and the store counts each (`brandReplaced`). A draft is keyed to that count, so a name left
  unsaved is not drawn on, or written into, the next brand. A cancelled pointer (a finger scrolling) is not a
  press away.
- **One left edge.** The "Ag" specimen has a fixed column from the spacing scale, so Headings and Body start at
  the same place whatever the font draws; a wider one is cut off. `5484-fonts` forces a very wide and a very
  narrow specimen at 1280 and 380.
