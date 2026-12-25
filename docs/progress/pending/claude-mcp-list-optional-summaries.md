## (2026-12-24) — MCP tools/list compacts a third step, under the same ceiling (#6203)

**What changed.** `compactSchema` in `mcp.ts` gives an optional top-level field no description inline. The required fields (`id`, `primary`, `neutral`) and the `$defs` they reach keep their summaries, and every other keyword is still the file's. `tools/list` went from 54,880 characters to 48,770, measured with #6086 merged. The alarm stays at 55,000 and the ceiling at 60,000 (owner Q-BL4 A on #6203, 2026-12-24: compress, not raise, a third time).

**Why now.** `main` was 61 characters under the alarm at `a4b240b`, and a new brand setting costs at least 91 before its summary: its name, type, enum and default. So no lane could add a setting. The comment beside the check still said there was room for about 20; it now says what was measured, and the count is out of the assertion's message.

**What an agent gives up, and what was checked.** The one line that said what an optional field is for. Three things hold in `test.ts` #6203: `list_levers` describes every optional field in words, as a lever or a non-lever field, so a setting can be found without knowing its name; a misspelled setting is answered with the field it is near, and a name near nothing with `list_levers`; `describe` on an unknown name answers with every field name. `theme_brand`'s own description now says that optional fields carry type, values and default only, and where the words are.

**Not changed.** The validator's messages. A near miss says "did you mean scrimStrength?" and does not also name `list_levers`; the field name is the better answer there, and the message is shared with the CLI.

**Trap.** `ownSummaryOnly` is gone. The independent walker in `test.ts` had a branch that kept an optional field's own summary; with it removed, a description on an optional field is "still inline" and fails by name.

**Changed since.** For an optional field with parts of its own, the list now gives the name and type only (owner decision 2026-12-24, A on #6404). Q-BL4 A's "names, types, enums, ranges and defaults stay" holds for a field with no parts.
