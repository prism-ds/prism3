## (2026-12-31) — Docs offers only the options a sheet reads, and Specs has its own (#4882, PR 10)

**What changed.** Seven of the twelve style guide options are gone from the panel, the file's record and the agent's `style-guide`: table header, description, name cell, token names, dimension display, paragraph spacing and text decoration (Q-DX6 A). So is the ignored `pixels`. Specs has Options, holding "Sections that need an author" (Q-DX10 A), which stood on the row since #6311.

**How each was proven unread.** Not by searching for its name: every sheet of two brands was drawn with the defaults and again with each option's other values, about 22,000 layers each, and compared field by field. The seven changed none. The other five did.

**Font sample stays.** The guide and `docs/45` both said the sheets don't use it. They do: it decides what the samples on Fonts and Font weight roles are bound to.

**Where an option is offered was wrong too.** REM showed for font and text sheets, which never print one, and not for grids, which do. `READ_BY` lists the kinds that read each option, and `test-style-guide-options.ts` draws the sheets to hold it. An option added later that no sheet reads fails there by name.

**`EXECUTOR_REVISION` 134.** `style-guide.ts` is in the executor's reach, so its gate asks for it. It names no set (`executor-reach.json`), so no built component reads as due.

**A saved record** with the old options reads as before without them, and an agent that sends one is refused by name.
