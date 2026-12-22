## (2026-12-22) — The prose gates read the shipped text they were missing (#1064, #1874, #1875, #4024, #4536)

**What changed.** `lint-us-english.ts` and `lint-voice.ts` now read the tokens package README, what each MCP tool returns
(results and refusals), and the word after a line break inside a JSON string. `lint-voice.ts` also reads the root README
and refuses "easily". The generated reports are promised by name in each gate, so dropping one from `regen.ts` fails.

**Why / what a diff cannot show.** Nothing banned was found in the newly read text except three phrases in the tokens
README, reworded here. The JSON fix blanks the escape in place instead of parsing
the file, so a hit keeps its line number and the release-record carve still finds its text. The MCP calls share the one
server start the gates already paid for. "Easier" stays allowed: a comparison between two named things is a claim, not a
verdict on the reader, and one Studio control uses it that way. So does "easily confused", which names a risk.

**Trap.** `PROMISED_REPORTS` looks like a copy of regen's lists that should be an import. The copy is the gate. In
`mcp-served.ts`, a refusal added to `mcp.ts` fails until a call in `CALLS` reaches it. That check reads refusals written
as `text({ error: … })`; sentences pushed into an `errors` array are scanned only where a call returns them. A refusal no call can reach
(`UNREACHABLE`) is scanned from its source wording instead, so being unreachable never means being unread.
