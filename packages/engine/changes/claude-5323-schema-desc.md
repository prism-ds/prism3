---
engine: minor
---
The descriptions the engine serves to agents are shorter and no longer name tracker ids. `schema/theme-schema.json` drops every `(#NNNN)` and `(owner Q-… A)` from its descriptions and the `OPTIONAL.` prefix from the fields that carried it, since `required` already says which keys may be left out. The `theme_from_brief` tool description no longer says the brief's prose is read: the engine reads the frontmatter only. `cli.ts --help` describes the brief as YAML frontmatter in either dialect, marks `--committed` as a maintainers' flag, and says what the component-specs file holds in plain words. No token name or value moves.
