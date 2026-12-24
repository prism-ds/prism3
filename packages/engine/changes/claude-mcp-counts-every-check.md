---
engine: minor
---
The MCP now reports every contrast check the CLI does (#6100). `theme_brand` and `theme_from_brief` counted each color against its own background only, so a brand the CLI failed on a second surface could come back with every check passing. `export_theme` said nothing about contrast; its answer now carries the same `contracts` report, and it still writes the files. No token and no example brand's output changes.
