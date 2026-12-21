## (2026-12-21) — The engine MCP orients a client on connect (#5170)

**What changed.** `initialize` and `server/discover` return `instructions`, and the server declares a `prompts` capability with one prompt, `start-here`, whose body is the same text. `INSTRUCTIONS`, `START_PROMPT` and `CAPABILITIES.prompts` are in `packages/engine/mcp.ts`; the README names them. All wording is DRAFT (#5170) until the owner approves it on the PR.

**How it is held.** `mcp-test.ts` takes its oracle from the served surface, not from the strings: every backticked name in the instructions must be a tool in `tools/list` or a skill URI in `skills/list`, and the `prompts` capability must be declared on both handshakes exactly when `prompts/list` answers. Dropping `prompts` from `CAPABILITIES` fails "handshake agreement" by name.

**What did not move.** No tool signature, no guaranteed token name, no `CONTRACT_VERSION`, no component contract, no `EXECUTOR_REVISION`. The engine MCP is not imported by Studio or the plugin, so neither bundle changes. PR-D (the `export_theme` consumer option) also edits `mcp.ts` and waits for this to merge.
