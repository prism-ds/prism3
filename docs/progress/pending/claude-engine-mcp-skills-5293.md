## (2026-12-17) — Engine MCP serves the shipped skills over MCP (#5293)

The owner's direction (2026-12-11) was that a user of the Prism3 connector should never have to upload a skill. The engine's MCP server now serves all seven skills under `skills/` through the Skills over MCP extension (SEP-2640): `skills/list`, `skills/get`, and `resources/read` of `skill://<skill>/<path>`. It reads each skill from its committed folder when it starts, never from a second copy, so `lint-skills.ts` stays the one gate on what the skills say.

### Why by hand, not the SDK

The figma-bridge serves its skills through the MCP SDK's `SkillsExtension` (#4646 step 2). The engine server has no dependencies (docs/07 §3), so `mcp.ts` answers the three methods itself and reads the `SKILL.md` frontmatter with a small reader of its own. The reader only handles the subset the shipped skills use (plain, quoted, and folded `>-` values), and anything else throws. A skill it can't read is left out and named on stderr, and the served-skill check then fails by that skill's name.

### The check

`mcp-test.ts` section 4 drives the real server over stdio. It reads `skills/` from disk on its own, never through `ENGINE_SKILLS`, and fails by name when a shipped skill isn't served (`skills: shipped skill <name> is served by skills/list`) or when a served file differs from its committed bytes (`skills: served skill://<name>/<path> is byte for byte its committed file …`). It also recomputes each digest and holds each entry to the MCP SDK's own `skillEntry` for the same committed files. That gives the hand-written frontmatter reader and digests a second, independent derivation. The SDK is a root devDependency, which `npm ci` installs, so the engine itself still has no dependencies.

### Left out

Step 2 of #5293, the fallback for clients without Skills over MCP, is #5170's orientation (`instructions` plus a start-here prompt). #5170 hasn't merged, so this PR doesn't build it. The skill files aren't listed in `resources/list`, the way the SDK's extension serves them, so a client without the extension finds nothing until #5170 lands. That choice is one of the readings on the PR.
