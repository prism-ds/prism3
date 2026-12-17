---
engine: minor
---
The last status tags are gone from the descriptions the engine serves to agents. Eight fields in `schema/theme-schema.json` opened with `OPTIONAL (Phase …).`, `OPTIONAL, OPT-IN (off by default…).` or `OPTIONAL — the disciplined 6th input.`. Each drops that opening, since `required` already says which keys may be left out. Each field's inline summary is now its first sentence; `summarizeDescription` in `mcp.ts` no longer skips a status tag. No token name or value moves.
