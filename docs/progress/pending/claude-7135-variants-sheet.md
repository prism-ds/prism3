## (2027-01-01) — A component's docs have a Variants sheet: its sizes, and every value in every state (#7135, step 2)

**What changed.** Usage gets a third sheet, Variants, between Overview and Guidance. Sizes moves there, and States becomes a table: each appearance, or
status, in each state, on both surfaces where the set has two. With Arabic on, a last section shows the component's `rtl/` set. Overview is
shorter by the two sections.

- **One table for every example on the sheet** (`variant-table.ts`), after the full variant table in the owner's hand-built docs (owner direction, 2027-01-01,
  comment 8282027243 on #7135, which goes ahead of the drawings approved the same day). It fills the column and never gets wider: a property that doesn't fit across goes
  down, as a group of rows. That goes by how wide the set's own variants are, so a brand that widens a field can change its table.
- **Our column is 1,560 wide, and the reference's is 1,640.** The sheets kept their width, and a level of row names takes 160, which is what lets four fields of 320 stand side by side.
- **An empty cell of each kind is built once and copied.** Its lines and bindings are a dozen writes, and the full table to come has hundreds of cells.
- **States can be on a part inside** (Q3 C, owner, 2027-01-01). Checkbox's, Radio's and Switch's rows have no state property, but the control in them does, and
  the row shows it as its own. So each example is the row with that part set. Only for a component that says it has states: Pagination holds parts with some too, and
  they are its items'. One that nothing in Figma shows would still have its states in words on Overview; no component is like that now.
  Each example records what was set (`setPart`), because the hand-edit check passes over what an example's parts show: that part in any other state is a person's.
  Both are read through the rename list, or a value an update renames would have set every untouched sheet aside as edited.
- **The count is the set's, not the definition's.** Button's values multiply to more than its 576 variants, because inset is for text buttons only.
- **The sample Arabic is Prism3's words on an example, which the hand-edit check read as somebody's typing.** So a right-to-left example is held to the sample
  its component's word has (`due`, `shown-words.ts`), and the component's own English on one counts as an edit. A mark of the words drawn is
  written at each example too, for the day a reader corrects a sample.
- **A right-to-left set is built after its component**, so the sheet drawn in the same run couldn't show it, and would have read as due straight
  after. `followTurned` draws it again. One somebody edited is left alone and its component marked as owing its sheets (`oweSheets`), because
  nothing else would have listed it: the ledger reads the plan, which doesn't move when the set arrives. A component whose updates are off is passed over.
- **The sheet says what it leaves out**, from the set and the examples drawn and not from the plan: Progress's sizes happen to show both its shapes, so shape is not missing there.
- **The sets are read once per draw.** The first version asked the set for a variant at every place, which doubled Button's calls to Figma.
- **The older panel is no measure for this sheet**, which shows far more. `test-usage-sheet.ts` holds Overview and Guidance to the panel as before, and
  Variants to a ceiling by how many examples it has.
- **Trap: a component's sheets are no longer one width.** A specs sheet whose tag doesn't name its layer is known by where it stands, which was beside two
  sheets. It is looked for beside three as well (`USAGE_WIDTHS`), or Clean up would have left it behind.
- **Trap: a host may have no `clone`.** The component stand-in doesn't, and each sheet drawn there was refused. Only the whole plugin suite showed it.
- **Not measured:** how long it takes in real Figma.
