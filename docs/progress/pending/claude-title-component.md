## (2026-12-22) — Title: one shared text part for the components that lead with a title (#2456, PR 2)

**What changed.** A new component, `Title` (28 members: ramp, size, weight, surface), and an engine helper, `titleRow()`,
that writes the row around it: a glyph cell beside a nested Title, centered on its first line. Nothing nests Title yet.
Toast, List item and Banner follow, one PR each.

**Why / what a diff cannot show.**

- **The proposal said no executor change; there is one.** Every set of more than one member is listed in
  `CANVAS_FURNITURE`, and the executor runs that list. `EXECUTOR_REVISION` is 93, reach `["title"]`, measured by
  `lint-executor-reach.ts`: no set already in a file comes due.
- **The validator ignored `excludeCoordinates`.** It expanded a binding key over every size and ramp, so it asked for the two
  label × x-small keys no member reads. `expandKey` now takes the exclusions and leaves out a key only when one entry
  removes every member that would read it. An entry that also names an axis the key does not still leaves a reader, so
  that key is still owed.
- **One weight axis over two type categories.** `weightIntent.group` may be a list, and each ref resolves against its own
  category's weights. A brand that ships one body weight keeps all 28 members, with regular and bold body alike, because
  label still ships two; the axis goes only when every category ships one.
- **The heights rules (#1758).** Title hugs its one text and pads nothing, so more text makes it taller. The helper's row
  and cells hug too, with no height or minimum, so nothing grows down a hugging column.

**The trap for PR 5 (Banner).** A Banner row built with the helper validates and then the projector refuses it: "part
'glyphCell' sits in a row a hugging text derives its width from … with no width the engine can state in px". Banner's body
text hugs up to a width worked out from its row, and `shownFlowWidth` (`anatomy-figma.ts`) can state only a glyph's own
size, not the width of a box around one. Giving the cell a fixed width does not help. PR 5 has to teach it a cell whose
only child is an icon-sized glyph. Banner's templated tone glyph (#5582) works in the
helper as it is: with the body set to fill instead of hug, all ten trial members project.

**The trap for PR 4 (List item).** `titleRow()` builds List item's bullet and icon rows, but not its numbered one. The
first-line rule checks that every part in the glyph cell binds the row's glyph size, and the number is text, which has no
size: "firstLine glyph key 'size.{size}.{type}.lead' is not the size of 'number' in 'glyphCell'". PR 4 has to teach the rule
a text marker, or keep the number's row out of the helper. `#2456 title/row number` in `test.ts` fails when that changes.

**`body` leads the ramp, not `label`.** Figma lists a set's sizes in the order its members first show them. The label ramp
has no extra-small size, so with it first Figma lists x-small last, against the size order the owner set (#2752). With `body`
first the order holds, and `body` becomes the default. Held for the owner as Q-TR13 on #2456.

**`ui.html` had no room.** Main's was 2,794,737 B of 2,800,000 and Title adds about 6 KB, after its wording was cut to say
each thing once. #5788 landed first and freed 172 KB there.

**A 76th set crossed the Update check's call cap.** `test-open-large-file.ts` allowed 1,200,000 host calls; main made
1,192,095 and Title takes it to 1,208,483. The cap is 1,300,000 now, raised for catalog growth as it was five times before.

**Held.** `componentSizes` keeps every Title size (Q-TR12 on #2456). Title's agent priority is 3 until its first host is
registered. No live Figma file was opened.
