## (2026-12-23) — No two tokens share a CSS name (#6102)

**What changed.** `buildTree` refuses a tree in which two token paths make one custom property, naming the property and both tokens. Figma's code syntax spells a name with a doubled or last hyphen as the stylesheet does.

**Why / what a diff cannot show.**
- The check reads the finished tree, not the names. The issue asked for it in `brandTheme`, which knows the names but not the paths. A brand curve named `role-enter` clashes with `motion.easing-role.enter`, a way in the issue didn't list. Studio, the MCP, the CLI, file review and the plugin's Apply all build the tree, so all of them refuse. It takes under 1ms.
- **A doubled or trailing hyphen is no longer refused.** The first cut did, as the issue suggested, and the review found saved brands that had built for months and stopped opening. Their values were right in the token files and the CSS. Only the code syntax was wrong, so `cssNameOf` now writes it as stock Style Dictionary does. The paste scripts carry any spelling the engine gives them.
- The CLI now builds the tree before it writes, so this reads "the engine refused" and not "could not write". The same two lines are in #6113.
- A clash is refused and not solved by renaming `subtle-fill`, which would move guaranteed token names.
- The token check joins names the same way, so `--my-ds-…` is a real token of a brand whose namespace is `my--ds`.
