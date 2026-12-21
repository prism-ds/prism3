## (2026-12-21) — Content model, first batch: the field defs (#5072, #5078)

Batch 1 of the 43 defs left in `NOT_YET_MODELED`. The owner approved the field name, kinds, overflow words and budget
shape on 2026-12-07 (#5078), so this batch reuses them as the pilots do and invents no vocabulary.

### What moved

- Nine defs gain `contentModel`: field-label, field-message, text-field, textarea, password-field, search-field,
  card-number-field, select, code-input-cell. They leave `NOT_YET_MODELED`; the ceiling falls from 43 to 34.
- Budgets only where the def's own prose states one: field-label `label` (3 words, its prop) and code-input-cell
  `digit` (1 character, its prop). Every other text prop leaves the budget unset.
- No contract moves: `component-contract --check` is clean, `COMPONENT_CONTRACT_VERSION`, `CONTRACT_VERSION` and
  `EXECUTOR_REVISION` stay put.

### Two things the batch had to settle

- **Field label's required marker.** `required` is a TEXT property (the `*` glyph) keyed on a boolean prop, and no
  content kind fits a boolean. The completeness arm admits it from a literal `MARKER_TEXTS` list with its reason, and
  fails the entry as stale if it stops being a boolean-backed text.
- **Code input stays listed.** Its cells sit in a native slot box (`items`, preferred `code-input-cell`) with no slot
  prop or node prop to carry a model entry, so no kind can name the box. Modeling it needs a prop, which is a
  public-API call for the owner, so it is the last def of this batch left in the list.

### The single-line word (owner decision 2026-12-21, reading 1 B on #5618)

Single-line fields (text, password, search, card number) and the code input cell clip a long value with no ellipsis
(#1758). The text kind gains `scroll`: one line, text past the edge is not shown, the input scrolls as you type, no
ellipsis. Those five defs (`placeholder` and `value`, and the cell's `digit`) use it; `truncate` keeps its meaning
(one line, ends in an ellipsis). The page gloss is per kind, so `scroll` on a list or a region reads as before. The
overflow arm reads `scroll` on a text entry as "the part does not wrap", like `truncate` and `grow`. The component
contract does not move: `scroll` was already in the `overflow` enum.

Owner decisions on the other two readings: code input stays listed (ceiling 34), and the required marker is admitted by
literal name in `MARKER_TEXTS`.
