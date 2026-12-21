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

### Trap for whoever re-verifies

Single-line fields (text, password, search, card number) clip a long value with no ellipsis (#1758), but the text
vocabulary has no word for "clips, and scrolls in code". They use `truncate`, the nearest word, and the overflow arm
passes because their parts do not wrap. That is a reading for the owner, not a settled word.
