---
engine: minor
---
The MCP's tool list is about half the size, so a session that only builds a page no longer carries most of the brand schema (#6404). In `theme_brand`'s `brand` schema, an optional setting that has parts of its own (`typography`, `motionPersonality`, `modeLevers`, `surfaces` and 18 more) now gives its type only. Every setting's name is still there, a setting with no parts keeps its values, range and default, and the required settings are unchanged. `list_levers` with `describe` returns any setting in full, and the server still checks every call against the full schema. The list went from 48,758 characters to 25,848, and the limit the tests hold it to came down from 55,000 to 30,000.
