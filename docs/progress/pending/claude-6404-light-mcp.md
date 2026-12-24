## (2026-12-24) — The MCP's tool list is half the size, and a nested brand setting is read from list_levers (#6404)

**What changed.** `compactSchema` in `mcp.ts` gets a fourth step. An optional brand setting with parts of its own (22 of them, `typography` and `motionPersonality` among them) carries its type inline and nothing beneath it. `tools/list` went from 48,758 characters to 25,848, and the tests' alarm from 55,000 to 30,000. Every setting's name is still inline, and so are the values, range and default of a setting with no parts.

**Why.** All ten MCP sessions of the agent round (#6288) carried the whole brand schema through every turn, and none called `theme_brand`. They were building pages.

**What an author gives up, and what was checked.** The structure of a nested setting before its first call. `describe` returns it exactly as the schema file has it, and the server still refuses a wrong nested value by its path. `test.ts` holds both.

**Fresh agents, real requests.** Two brand requests went to a fresh agent on the old list and the new one, and a page request to the new one. All four brand sessions called `list_levers` with `summary`, then `describe` for the settings they needed, then `theme_brand`, which accepted the first try. So the old inline structure was carried and not used. A session starts at about 11,900 tokens, from 24,300.

**The owner's rule, taken one step further.** Q-BL4 A on #6203 (2026-12-24) kept an optional field's type, values and default inline and dropped its words. This keeps that for a field with no parts.

**Trap.** A client that checks arguments against the schema before it sends them no longer catches a wrong nested value. The server does.
