## (2026-12-24) — Commands have a page (#5983)

**What changed.** `/docs/reference/commands.html` lists every agent-link command with what it writes and what it says when it refuses, every MCP tool, and every command-line entry point. It is in the rail under Reference. `commands.json` stays where agents fetch it.

**What a diff cannot show.** The page is drawn from `commands.json`, which `emit-agent-reference.ts --check` already holds to the code, so a new command appears with nothing to write here. The design's drawing shortened the refusals to "Refuses when"; this page quotes the plugin's own message instead, because a shortened one would be a second wording to keep true. Input schemas stay in the JSON.
