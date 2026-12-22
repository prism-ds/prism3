## (2026-12-22) — Content model, third batch: the next twelve defs in the list (#5072)

**What changed.** Twelve defs gain `contentModel`: toggle-button, badge, tag, tag-group, divider, accordion, segmented-control-segment, segmented-control, link, button-group, toast and counter. They leave `NOT_YET_MODELED`; the ceiling falls from 25 to 13. No vocabulary is new and no contract moves.

### What a diff cannot show

- **Tag and Divider are the first to use a budget `max`.** Tag's prose gives a usual length and an upper one ("one word where possible, two or three for a specific entity"), and so does Divider's ("one short word", "one or two words").
- **Badge has no budget.** "One or two words" is the contained label's length; an inline label can name the whole state. One budget per prop can't say both.
- **Badge's wrap is stated for the inline label only.** The contained label's rests on #1758's rule that text wraps.
- **The segment's label says `grow`, as Tab's does.** Both stay on one line, fall back first, and wrap only as a last resort (#1758, C2).
- **Segmented control states no overflow.** Options that don't fit become a select, and none of the approved words says that.
- **Five one-line admissions.** Toggle button, Badge, Tag, Divider and Link wrap in code and hold one line in the design file.
