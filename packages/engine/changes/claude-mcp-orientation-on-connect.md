---
engine: minor
---
The engine MCP now tells a client what to do first when it connects. `initialize` and `server/discover` carry an `instructions` string that names the first call and the skill to read, and the server declares a `prompts` capability with one `start-here` prompt that returns the same text. No tool signature and no token name changes.
