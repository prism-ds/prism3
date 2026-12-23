## Anatomy rules

### hit-target-floor

- **Must:** clear a 44px hit target at an interactive control's default size, at comfortable and spacious density. A field control's medium binds `size.md.min-height`, the emitted `max(size.md.height, 44)`, because the plain `size.md.height` rung is 36 on a compact brand; a labeled row binds its own `min-height` rung. A small field binds `size.sm.height`, the small Button's height, and does not grow on touch, so medium is the size for touch (#4017).
- **Mistake:** stating SC 2.5.5 as a guarantee for every size in shipped prose. It is an intent: the small size and compact density sit below the floor on purpose.
- **Settled by:** #1443

`lint-hit-target` measures each control's default size. Its exceptions are compact density, the
small size of the defs in its `SMALL_SIZE` list, the flush text buttons in `FLUSH_MEMBERS`, whose
44×44 (24×24 at small) target is extended in code and must be stated in the def's `codeOnly`, and
the flush icon buttons and the slider thumb in `CODE_SIDE_TARGETS`, whose target is extended in code to 44×44 at every
size and must be stated in both `codeOnly` and the shipped `docs` `implementation` list. A def that is not a
control of its own is listed in `EXCLUDED` in `packages/engine/lint-hit-target.ts` with a
reason, and a part inside a control that is a target of its own (Tag's ×) in `INNER_TARGETS`.
See `packages/engine/components/select.ts` and `packages/engine/components/text-field.ts`.

### height-is-a-floor

- **Must:** in code, give a box that holds text its height rung as `min-block-size`, and say so in `codeOnly`. In the anatomy, prefer `minHeight` on a hugging box, as Select does; Figma may draw a fixed height.
- **Mistake:** `height` in code, or a box around text that depends on a fixed height or a line count. Text at 200%, or with the reader's own spacing, is cut off.
- **Settled by:** A1 on #1758

WCAG asks that no text is lost at 200% (1.4.4) or with the reader's text spacing (1.4.12); it names no technique, so the
floor is Prism3's stricter rule. 1.4.12 sets the spacing: line height at least 1.5, paragraph spacing at least 2, letter
spacing at least 0.12 and word spacing at least 0.16 times the font size. Components don't ship as code yet (#3408), so
check the def now (each part that binds a height and holds text states the floor in `codeOnly`), and the rendered
component once there is one: apply all four values at once and look for text that clips or overlaps.

### one-line-label-fallback

- **Must:** give a row built to stay on one line its fallback (the tab list scrolls, the segmented control becomes a select, horizontal nav moves items to More, breadcrumbs collapse), and state in `codeOnly` that the fallback engages at 320 CSS px and at 200% text. A label wraps only when one item is still wider than its container.
- **Mistake:** a never-wrap label with no stated fallback, or one whose fallback is tied to a viewport and misses 200% text.
- **Settled by:** C2 on #1758

WCAG 1.4.10 Reflow asks that, at 320 CSS px wide, vertically scrolling content needs no scrolling in two dimensions,
except a part that needs a two-dimensional layout, such as a data table. Rendered: view it at 320px, then with text at
200%.

### text-wraps

- **Must:** let a def's text wrap, and describe the wrap in the text part's note and in `codeOnly`, as Tag, Select and Button do. Wrapped text stays whole at every size and needs no second control to read it.
- **Mistake:** cutting text off with an ellipsis, a clamp or a fixed box, or adding an exception for a component that does. Ask on #1758: the first one is designed with its reveal.
- **Settled by:** E1 on #1758; D3 on #1758

"Wrap by default" is a **Prism3 rule, stricter than WCAG**. WCAG accepts cut-off text when the full text is available on
focus or activation, or on a linked page, and something shows that more exists (1.4.4 Resize Text, 1.4.12 Text Spacing).
A team that customizes a component may cut text off only where it meets that condition, and says how:

- **"Available" is WCAG's bar; ours is higher.** Our house test is that the full text reaches keyboard, touch, screen
  reader and 200% text zoom users alike, all four. A miss against the house test is not by itself a WCAG failure. Say
  which one a note means.
- **A `title` attribute does not qualify.** It is user-agent content, outside 1.4.13, and it does not open from the
  keyboard or on touch, so two of the four groups never see the text.
- **A tooltip qualifies only if it opens on focus as well as hover, stays open while hovered (hoverable), stays until
  dismissed (persistent), and closes without moving the pointer (Escape).** That is 1.4.13 Content on Hover or Focus.
  The trigger must also show that more exists, which the ellipsis does. A hover-only tooltip fails keyboard and touch.
- **A native single-line input is exempt from the ellipsis rule, not from growing.** Its text scrolls with the caret, so
  it stays reachable and is not truncation. In Figma it clips at the edge with no ellipsis (Text field). The box still
  has to resize with its text (F80), so a text-size or spacing change must not clip the line.
- **Spacing overrides count.** Truncated or clamped text has to survive the reader's 1.4.12 spacing: a box sized by
  lines, or by a fixed width, hides more once the spacing grows (F104). The brand's own spacing need not reach those
  values.
- **Reflow is a separate test.** 1.4.10 asks for no two-direction scroll at 320 CSS px (the 400% case). 1.4.4 is the
  200% test. Do not cite one for the other.
- **A gate holds it.** An `engine-test` arm fails on a `contentModel` whose overflow is `truncate` or `clamp`, and on a
  sentence, in a def or in a page or `.ai.json` generated from it, that cuts text off: `truncate`, `ellipsis`, `clamp`,
  "cut off", a line limit, `text-overflow`, `nowrap`, `overflow: hidden`, or a text that clips. A sentence passes when
  each such word is negated right before it ("rather than truncating", "never truncates", "no ellipsis"), or in a
  "don't" line. Saying the full text is reachable does not clear it. The arm's literal list is for sentences that use
  the word for something else, such as Pagination's gap glyph or a clamped number, one sentence at a time with its
  reason, and an entry whose sentence is gone fails.
