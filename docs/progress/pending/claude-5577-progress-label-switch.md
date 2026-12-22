## (2026-12-22) — Progress always shows its label in Figma, as in code (#5577)

**What changed.** Progress's Figma-only `label` switch is gone, and `↳ label text` is `label text` (owner decision, question 2 A, 2026-12-22). The panel reads: `label text`, `value`, `↳ value text`, `↳ complete value text`, `message`. A placed bar keeps its words. **A placed bar whose label was off shows it again.**

**What a diff cannot show.** The header could be an empty band only because both of its texts could be off, and the value slid to the start edge when only the label was. With the label always drawn, neither can happen, so there is no layout change.

**The trap in the ledger.** #5476 declared `label text` → `↳ label text`. Declaring the way back beside it would be a loop, which `renameProperty` refuses. That row is replaced rather than joined: a file from before #5476 already holds today's name, and one built since is renamed by the new row. Slider's two readouts were handled the same way.

**On an existing set** Update renames and removes, and cannot reorder. `value` then needs one drag, to sit under `label text`; if the two drags on #5577's list were already made, it needs none.

**In the property gate** (#5841, merged first): Progress `header` leaves the boxes allowed an empty band, and `label text` joins the plain texts that only some variants show. So the switch can't come back unseen: the gate names the empty band it would bring.
