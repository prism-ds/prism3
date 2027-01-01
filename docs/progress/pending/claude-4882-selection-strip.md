## (2027-01-01) — Docs names the component selected in Figma, and draws its specs (#4882, Q-DX5 A)

**What changed.** Select a component and the top of Docs names it, says how its usage and specs stand, and offers "Draw specs for Button". The press also adds the component to Chosen. The sentence and the button on the Specs row are gone. With nothing selected there is no strip. All new words are DRAFT.

**It is the strip a file that only uses the library already has** (`selection-sheet.ts`), with one more sentence. The plugin now also sends which component Docs lists the selection under (`lead`), for one Prism3 built in this file, and the sentence reads that component out of the rows' own state. Any other component keeps today's words: whose it is, and whether this page has its sheet.

**Joining Chosen** happens where the sheet is drawn, in the plugin, and only once it stands. Before, a file on None moved to Chosen with an empty list. Under All nothing changes. A component in the list comes back if somebody deletes its sheet, as any chosen one does.

**This was the last of the twelve PRs** in the Docs build brief.
