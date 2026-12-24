## (2026-12-23) — A brand with a value of the wrong type is refused by name, and Studio always starts

**What changed.** `brandTheme` checks the type of every brand field before it reads one (`packages/engine/brand-shape.ts`) and refuses the first wrong one by name, such as "name: 2026 is invalid — must be text". Every route calls it, so Studio, the plugin, the CLI and the MCP server now agree. Studio's start-up guard covers the first render: a saved brand it can't draw is offered to export or clear, as a refused one is. A saved or file brand that can't be migrated is left as stored, so the panel says what is wrong with it.

**Why / what a diff cannot show.**
- **The schema already said all this, and two hosts can't read it.** `emit-dtcg.ts` reads `theme-schema.json` from disk, so only the CLI and the MCP server held a brand to it. The table is typed by hand, and `test.ts` holds it to the schema: 446 fields, 1,907 wrong values, each refused by name.
- **What the table leaves out is held elsewhere.** A setting with a fixed list of values keeps its own refusal, which names the choices. The schema walk covers those fields too.
- **A blank setting is one not set.** A `design.md` line such as `linkPalette:` reads as null, and such brands load today, so blanks are dropped before the check, in the engine and where Studio takes a brand in. `typography.families.code` keeps its null, which means no code font. A null on any other font category (#415), or inside a list, is refused.
- **An unknown field is still ignored**, so a brand saved by a newer build opens as before.
- **The two guards are separate.** With the type check off, Studio still starts without the brand; with the first-render guard off, only `a brand the first render stops on` fails.
