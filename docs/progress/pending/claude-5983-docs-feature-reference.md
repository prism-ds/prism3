## (2026-12-24) — A feature missing from the feature reference fails a gate (#5983)

**What changed.** `features.md` and the ecosystem map's `ecosystem.json` list the same features, and only the map was held to the code. Each row of the reference now names the feature it covers, and `lint-ecosystem.ts` fails by name when one is missing, or when a row leaves out a surface, an agent-link command or an MCP tool the map has. The page gained 27 rows for what it didn't list.

**Why a gate and not a generated table.** The issue offered both. The map's "where to find it" lines are older than the panel's menus, so generated cells would have replaced checked words with stale ones. Two entries the gate would have locked in wrong are corrected: Studio shows two of the decisions log's notes rather than the log, and Start does read a brand from a Figma file.

**What it can't see.** It doesn't judge the words in a cell, only that a surface is ticked and the commands are named. Features the map doesn't carry (component specs, adding a brand, Arabic type, the cover, the command line) still need someone to add them.
