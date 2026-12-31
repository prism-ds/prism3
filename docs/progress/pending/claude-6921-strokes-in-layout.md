## (2026-12-31) — "Strokes included in layout" set by hand is counted and kept (#6921)

**What changed.** Turning Figma's "Strokes included in layout" on or off on a variant, or on a box inside it, counts as a hand edit. Keep holds it, and Overwrite puts Prism3's back. Before, the update put it back and nothing said so. `EXECUTOR_REVISION` 131, with nothing redrawn.

**Worked out, not recorded.** The field was left out of the as-built hash on purpose (#4599): hashing it moves every built layer's. Two versions of this PR were wrong, each caught by a check:

- **Recorded beside the hashes.** `lint-executor-reach` failed it for almost every set, rightly: a new field on every record is a change to every set in every file.
- **Held against today's plan.** A brand's lever moves the setting: Tag's pill has it on and its underline off, so 30 untouched variants of a rebranded Tag read as edited, and Keep would have held the new look back. `test-update-apply.ts` and `test-accepted-edits.ts` caught it.

**The rule now** (`strokes-in.ts`). Today's value is never asked about, since an update writes the same. Where the variant was built from today's plan, that plan says what Prism3 drew. Where the plan has moved, the layer's own strokes, weights and padding say it, as the engine works the setting out from them (#4599), and only a value neither they nor
today's plan give is somebody's. Read over every component under three brands, those fields gave the drawn setting on 15,275 boxes and another on 111, in Nav item, Badge, Toggle button and the underline Tag. The last is now "can't say"; in the others today's plan has the drawn value.

**The one thing recorded** is a value somebody accepted as baseline, on that variant alone, since nothing else can say it was settled.

**What it can't say.** Where a version or a brand change moved the plan and the layer's sides have different weights, as an underlined field's do, an edit there isn't claimed, and the update still writes over it.

**It also ends a size's silent removal.** A variant with only this change went with its size when Remove sizes turned off was ticked, and `update-a-file-safely.md` listed it among the changes that leave no trace. It is kept and named now, and off that list.

**Left out.** A grid, where Prism3 doesn't write the setting; a slot, where it doesn't always; and a nested instance, where the setting is its component's.

**The trap for whoever re-verifies.** To the record a kept one looks just like one accepted earlier (#6969), since both agree with it. Taken for that, it goes on reading as edited after somebody puts it back (`strokes/next version`).
