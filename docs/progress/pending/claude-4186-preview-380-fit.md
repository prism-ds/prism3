## (2026-12-11) — The Preview at 380: the grids stack, the type sample fits, Durations and Font family fit their cards (#4186)

The Studio UI audit (#4104) found specimens in the Preview running past the pane at 380, the plugin's minimum width,
and the type sample breaking words mid-letter. It also found two tables past their card at 1280. The owner decided
each part on 2026-11-20 (all A), and 4186.3's follow-up on 2026-12-11 (also A).

**Re-measured on `main` first.** At 380 a specimen ground's content is 160px wide (pane 380, card 248, ground 198).
- **The type sample's display line** is now `display.3xl.default` at 160px: the prism3 preset ships no
  `display.md.strong` since #5205, so the sample takes the largest display style. Every word broke after a letter or two.
- **Three grids force columns into 160px:** the text color tables (107 + 107 + 150px), the Base and Inverse tiles
  (2 × 73px), and the button and link rows (120 + 96px). The Interactive Primary header's token pill was squeezed to
  three characters.
- **Density** was already in its named scroll box (#4270 did it), so it needed nothing.
- **Durations** ran 11px past its card at 1280.

**What changed:**
- **The type sample (4186.1 A).** A line is drawn at its style's size unless a word would not fit the pane; then at the
  largest whole pixel size at which every word fits, with "Shown at 47px to fit. Its size is 160px." under it
  (approved by the owner, 2026-12-11). It is **measured**, per line, on layout, resize and font load, not capped by a
  ratio: a face's widest word in ems varies by face, case and tracking, and the smoke test holds every line to its
  emitted size at 1440, which a ratio cap could break. `.tsm-text` no longer breaks inside a word.
- **The grids (4186.2 A).** A specimen ground is a named container, and each grid stacks to one column below the width
  its own columns need: the text color tables below 500px, the button and link rows below 320px, and the tiles below
  200px. The first two are the widest min-content on the prism3 example at 1280 (492 and 303px), rounded up; the tiles'
  is a sweep of the ground's width (two across hold down to 192px). An Interactive block's header row wraps with its
  rows, its pill on its dots. Named, so the preview's unnamed container queries still answer to their own containers.
- **The thresholds are not the guarantee.** CI's Linux fonts set these cells about 20px wider than macOS, and the first
  head ran past by 6–7px there. The text color tables' Token column now takes its own content as its floor
  (`minmax(min-content, 244px)`), its pills wrap at their dots, and a stacked cell wraps its sample and ratio. So the
  table gives way at any font width, and the stacking point only decides readability. Checked locally by widening
  every glyph in the grounds by .03em and .06em: the old CSS fails as CI did, and the new passes.
- **Durations** is in `scrollBox('Durations')`, as the Type tables are.
- **The Font family table (4186.3 A, 4186.3b A).** The specimen wraps, and in this table only Family and Availability take
  their content's width rather than the 148px floor. Wrapping the specimen alone left the table 34px over: the
  question and the measurements are on the issue.

**The arm,** `test:chrome` §4186: both hosts, both themes, 380 and 1280, Brand, Surfaces & fills, Interactive, Shape,
Motion and Type. It reads geometry and words in the page:
- a specimen's right edge against its ground's content box, outside a scroll box;
- each word's line boxes;
- each header pill's drawn width against its text;
- each sample line's drawn size against its style's, and its size line;
- the Durations and Font family tables' boxes.

On `main` it fails 72 of 144. It is scoped to the elements the issue names. Motion's own specimens at 380, the Brand
page's shape row at 380 and the other Type tables at 1280 run past too, and are filed as #5286.

**Mutations,** each after a `wip:` commit and reset after, each failing by name:
- the text color tables' stacking rule dropped;
- the type sample's fit dropped (an unfitted word runs on whole, past its ground);
- the Durations table out of its box;
- the Family and Availability fit dropped;
- the header row's wrap dropped.
