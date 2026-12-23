## (2026-12-23) — List item's icon column holds its icon, and a suite finds any part larger than its cell (#6200)

**What changed.** `list-item`'s `markerBox` hugs its icon at `type=icon`, and the row carries `firstLine`, so the text (in a new `textCell`) starts half the difference down where the icon is the taller. `test-cell-fit.ts` builds every component at the default brand's px and names any part larger than the box that holds it.

**The two findings got opposite answers.** List item's column was one line tall, and the item is no taller than its line, so a 32px icon at large left the item by 2.5px each way. That is a fault, fixed the way Checkbox.Row's cell was (Q852: the cell is the taller of the control and the line). Switch.Row's 32px switch in a 21px cell is on purpose: Q3153.2 A kept the cell at one line, because growing it takes the medium row from 44 to 48. The def said "still open"; it now says on purpose, and the suite holds the switch inside its row at each size and density.

**The projector carries the pair only where it means something.** List item's bullet and number share the icon's cell at other types. The validator now admits a part no variant draws beside the glyph, and the plan leaves the pair out where such a part has the cell. FieldMessage keeps its pair with no glyph drawn, because there the pad holds the row's height: a first version that asked only "is the glyph drawn?" moved its plans.

**What else the suite finds: nothing new.** Four parts are larger than their box on purpose and named: the slider's thumbs on its track, the halo around a thumb, the switch, and Banner's invisible line that puts Close on the message's first line. The suite builds at the default brand's px and again at spacious, where controls outgrow their lines. A clipping box is skipped, so the bold label reserves are not listed.

**Update.** The text layer moves into the new cell with its id. A variant whose text layer was edited by hand is left whole, which is the existing rule for a layer moved inside a hand edit.
