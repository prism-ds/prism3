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

**More than one brand in the file:** give the file's own brand as `brand`, and the others in `brands`, each a whole `BrandInput`
with an `id` of its own. `theme_brand` and `export_theme` take both. The result's `brands` lists every brand with the mode that is its light,
dark and high contrast. Each one you added also has `dropped` (each setting its input has that it couldn't bring, and what the file kept), `snapped` (each
duration moved to one the file has) and `recoloredPalettes` (each color in the file it changed). When `brand` already holds modes for a
brand in `brands`, that brand is updated, and three more lists say how: `kept` (each setting that stayed as the file has it),
`notKept` (each one that doesn't work with the new version, so it follows it) and `brought` (each one set where the file had
nothing, and only for a brand made in Studio or added by an earlier version: for any other, a new setting is taken without being
listed). Each contrast failure says its `brand` and `appearance`. Report `dropped`, `kept`, `notKept` and `brought` to the owner.

## Getting the brand into Figma

- **By hand:** the owner opens Start in the plugin, uses **Import a design.md**, then runs Update file with
  Theme ticked.
- **By the agent link**, with the plugin open and the link on: `theme_from_brief` returns `derivedBrandInput`; send it as
  `apply-theme`'s `input`. A refused apply names each collision with its key: ask the owner which to skip or rename, and
  send `collisions` back. Then run `file-setup`, which draws the cover from the new brand.
- `apply-theme` replaces the file's brand settings. If the file already has a brand, ask first, and start from that
  brand's own `design.md`. It keeps a variable or style somebody changed by hand and names it in the result. Send `replace: true`
  only once the owner has seen those names and wants Prism3's values.
- **To add a brand beside the one it has,** the owner opens the brand menu in the plugin, chooses **Add a brand…** and imports its
  `design.md`, then runs Update file with Theme ticked. Don't send the second brand alone as `apply-theme`'s `input`: it
  would replace the first.
- **To show an added brand,** set the frame's `brand` mode to it, and its `color` mode to `light`, `dark`, `hc-light` or
  `hc-dark`. Nothing is swapped or rebound, and no layer binds a `brand/*` variable.
