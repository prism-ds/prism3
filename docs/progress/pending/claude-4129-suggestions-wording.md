## (2026-12-07) — score_consumption's suggestions wording says "when one is close" (#4129)

**The change.** One clause in the `consumption` output description of `score_consumption` in `packages/engine/mcp.ts`. It said `suggestions` gives the nearest real name for each invented ref. It now says the nearest real name for an invented ref when one is close, with the rest of the sentence as it was. The owner approved the wording on #4129 on 2026-12-07; #5075, which added the suggestions, merged first and this branches off it.

**Why.** The suggestion is only made when a real name is near, so an invented ref can come back with none. "For each" promised a name for every ref.

**Fallout.** `docs/public/reference/commands.json` is regenerated. Two guide claims fingerprint the `mcp.ts` block this clause sits in (`agent-link.md` and `features.md`, both about the engine's MCP server generating and checking tokens). I read both: neither mentions suggestions, so the claims hold and only the fingerprints were restamped. A change note is owed because a committed artifact moved, so it is a minor one.
