## (2026-12-23) — The MCP answers one token, one group or one variant (#6007, #5993)

**What changed.** `get_tokens` (`packages/engine/mcp-tokens.ts`) looks up tokens and groups for a brand. `get_component` keys each token by the variant it is for, carries the accessibility rules and the minimum widths, and takes `variant` for one variant alone. The connect instructions put building UI first. `export_theme` says where it wrote.

**Why / what a diff cannot show.** Three fresh agents given only the server and a screen to pick tokens for each exported the component contracts, about 20 MB, because `get_component` listed four paddings for three sizes and named none. The spec already held the answer in its row keys; the tool dropped them. `bindingOf` puts them back in the fewest conditions: it drops each axis a property doesn't move on, then merges rows that differ on one axis.

**Traps.**
- The conditions made Button's answer longer than the 25,000 character limit, which is not raised. The limit now holds for any brand, by leaving out the WCAG list and then the values, each named in `omitted`. Before, a brand with extra modes passed it silently.
- `tools/list` sits near its 55,000 alarm. The new tool's room came from cutting repeated prose in the other descriptions, `export_theme`'s most of all. Most of that list is the brand schema, which an agent building UI never needs; shrinking it is a question for the owner on #6007.
- The color table has a row for a leading icon whether or not the button has one. Only the size table knows it is drawn, so a part missing from the matching row of a table is not drawn, but only when some variants lack the part. A part every variant has can miss a color row because it isn't painted there; the first version dropped it, and a menu item lost its height and padding (review).
- The defaults don't always go with a pick: a flush button is always `appearance: text`. The answer takes the nearest variant that exists and names it, and a pair that never goes together is refused.

The tool name, the `variant` argument and the instructions' wording are the owner's to change: options are on #6007.
