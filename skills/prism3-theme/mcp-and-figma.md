# prism3-theme — the MCP, and Figma

Part of the `prism3-theme` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## If you have the MCP surface

`list_levers` enumerates the knobs and their allowed values. `theme_from_brief` takes a
`design.md` brief in either dialect directly — the callable form of this skill's loop. For a
standard brief it also returns `xWarnings`, the `x-prism3:` keys and typography faces it skipped, as the CLI prints them.
`theme_brand` compiles a `BrandInput` you already hold. Both return the contract results,
alias integrity and the notes by default; the token tree and the `.ai.json` come back only
when asked for with `include`, and they are large. To get the actual files, call
`export_theme`, which writes them to a directory and returns a manifest. `validate_brand`
checks an input against the schema without emitting.

## Getting the brand into Figma

- **By hand:** the owner opens Start in the plugin, uses **Import a design.md**, then runs Update file with
  Theme ticked.
- **By the agent link**, with the plugin open and the link on: `theme_from_brief` returns `derivedBrandInput`; send it as
  `apply-theme`'s `input`. A refused apply names each collision with its key: ask the owner which to skip or rename, and
  send `collisions` back. Then run `file-setup`, which draws the cover from the new brand.
- `apply-theme` replaces the file's brand settings. If the file already has a brand, ask first, and start from that
  brand's own `design.md`.
