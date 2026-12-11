## (2026-12-02) — The Figma bridge serves prism3-build-screens as an MCP skill (#4662)

**What changed.** `prism3-build-screens` joins `BRIDGE_SKILLS` in `tools/figma-bridge/server.ts`, now that its `SKILL.md` is on `main` (#4632). A client that speaks the MCP Skills extension finds four skills with `skills/list` and reads this one at `skill://prism3-build-screens/SKILL.md`. Like the other three it is served at arm 2 only. `docs/public/reference/commands.json` lists it, and the bridge README and `tools/CLAUDE.md` count four skills. This closes item 1 of the #4646 refining arc.

**Skill only, not a resource.** Like `prism3-bridge`, it gets no `prism3://skills/prism3-build-screens` resource: `resources/list` stays the five owner-approved resources (Q3300.3 A), and a sixth is the owner's call. So its `skills/read` arm checks the sentinel ("One workflow, two targets.") in the skill read alone, with no resource to compare against. The URI list and the sentinel are written by hand in `test-agent-bridge.ts`, not read from `BRIDGE_SKILLS`.

**Mutations, each failing by name.** `prism3-build-screens` dropped from `BRIDGE_SKILLS` → `skills/list` and `skills/read: skill://prism3-build-screens/SKILL.md …`. Skills served below arm 2 (`armView`'s `skills: arm >= 2` lowered to `arm >= 0`) → `arm/0-skills` and `arm/1-skills`.
