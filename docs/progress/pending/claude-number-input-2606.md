## (2026-12-22) — Number input: a typed number with minus and plus inside the field (#2606)

**What changed.** One new def, `number-input` (84 members), from the field factory's fourth edge, `steppers`. It follows the proposal the owner approved on 2026-12-22, A on all seven questions. The pages that called it "a number field, not built yet" name it.

**Why / what a diff cannot show.**

- **The proposal's wrapper would have left a gap.** The engine refused a switch and a state rule on one part, so the proposal put the switched pair in a wrapper that read-only drops. With the switch off that wrapper's children are all hidden, and the host keeps such a frame at its size (#5424). The schema now lets a switch sit on a part some states leave out, as long as the resting member keeps it.
- **The disabled glyphs need the ink for the disabled fill, and only there.** Counter gets it from `hostInk`, but Counter keys no resting `icon`. A field does, so the resting ink would have sat on both buttons as an override and hidden the disabled look at a limit. `hostInkStates` limits the push to the states named.
- **14, 15 and 14px without a new value.** Those are not steps of the space scale. Each button is centered in a cell as wide as the field's icon, as Select's chevron is, and the first cell starts a 44px span. The button reaches past its cell evenly, as Slider's halo does its frame.
- **The hit target gate measures through cells.** It compared siblings in one row. It now walks the layout to each button's center, and holds a host's stated hit area to the field's own height. Counter reads 52px where it read 60: the old sum added the value cell's padding on top of a minimum width that already includes it.
