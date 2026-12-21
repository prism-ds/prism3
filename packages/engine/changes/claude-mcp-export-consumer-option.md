---
engine: minor
---
MCP `export_theme` takes an optional boolean `consumer` (#2553, DRAFT name). `consumer: true` writes the handoff set a client team receives: the base and overlay token files, with no single-file tree (`<id>.tokens.json`) and no unprefixed `tokens.json` or `ai-metadata.json`, and `<id>.ai.json` names `<id>.base.tokens.json` as its companion. Left out or `false`, the output is byte-identical to before, so agents keep the single-file tree. A non-boolean `consumer` is refused by name. An added optional input field: no break, no guaranteed token name moves, `CONTRACT_VERSION` is unchanged.
