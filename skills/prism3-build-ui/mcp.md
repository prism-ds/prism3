# prism3-build-ui — the MCP tools

Part of the `prism3-build-ui` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## If you have the MCP surface

**Ask for the fact, not the files.** To build UI you need three calls, and the first answer you get is usually enough:

- `list_components`, once, for what exists.
- `get_component` for a component you place.
- `get_tokens` for everything else: the page, a card you draw yourself, text, gaps and corners. Pass a group to choose
  from it (`"names": ["color.text", "radius", "space"]`), or a token to read its whole entry. Ask for several names at once.

**List, then get, before you compose.** Call `list_components` for every component's id, name, summary and
status, then `get_component` with the `id` of each one you place. It returns the component's props with their
allowed values and defaults, its accessibility rules, each part with its tokens, when to use it and when not (`whenToUse`,
`avoidWhen`) and its partners. Under a part, a property is one token when it never changes, or a map of the size, state or
other variant to its token: `{ "size=small|medium": "space.100", "size=large": "space.150" }`. `fixed` holds a size no token
carries, such as a button's minimum width, beside `buildWidth` and `buildHeight`, which are how large the design file draws it. **When you know the variant, ask for it:**
`"variant": { "size": "large", "state": "hover", "leading": "true" }` returns only its parts, one token each, and leaves
the prose out. Pass the same `brand` you gave `theme_brand`, and the token names and values come back
resolved for that brand. Build from that answer, not from what a component of the same name usually does elsewhere.
A component `list_components` does not return does not exist yet: leave it out and name it ("Say what you can't
build").

**When a build needs the files**, call `export_theme` to write them to a directory (the host must grant file access):
the brand's tree (`<brand>.tokens.json`), the base + overlay set rule 3 builds from with the phone-size and
reduced-motion overlays, its metadata sidecar (`<brand>.ai.json`) and its Figma files (`figma/`). The names are the
ones `packages/engine/cli.ts --out <dir>` writes. For a handoff to a client team, pass `consumer: true`: it writes
the same set without the single-file tree, and the sidecar names the base file as its companion.

The answer names the absolute path of the folder it wrote to. `theme_brand` returns only the contract results and
notes unless you ask for the tree with `include`, and the tree is too large to read through a tool result.

When you finish, `score_consumption` runs the self-check (`finish.md`) for you: it flags invented
names and raw primitives, and scores each `{fg, bg, kind}` pair in every mode. Give it each
name as your code writes it: a CSS custom property scores as it stands (`--pds3-color-text-primary`,
the brand's own `--<root>-…` prefix, or either inside `var()`), in `refs` and in a pair's `fg` and
`bg` alike, so don't translate it back to a dotted path first. `canonical` gives the token path
each custom property resolved to. For an invented name, `suggestions` gives the nearest real one in
the spelling you wrote, when one is close; check that it is the role you meant, swap it in, and
score again. When a name fits several real tokens, `alternatives` lists them and picks none: choose by what each is
for. A name in neither has no close match: look the role up instead. The skill and
the MCP compose: the MCP gives you the *data*, this skill is the *discipline* for using it.
Without the MCP (a committed catalog), the discipline is identical — you read the tree from the
file. From a `design.md` brief, compile it first (`theme_from_brief`, or the CLI), and pass its
`derivedBrandInput` as `score_consumption`'s `brand`.
