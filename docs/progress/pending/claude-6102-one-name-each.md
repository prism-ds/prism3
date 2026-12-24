## (2026-12-23) — No two tokens share a CSS name (#6102)

**What changed.** `buildTree` refuses a tree in which two token paths make one custom property, naming the property and both tokens. A brand saved with such a name opens with the name changed (`name-clash.ts`). Figma's code syntax and the token check spell a doubled or last hyphen as the stylesheet does.

**Why / what a diff cannot show.**
- The check reads the finished tree, not the names. The issue asked for it in `brandTheme`, which knows the names but not the paths. A brand curve named `role-enter` clashes with `motion.easing-role.enter`, a way in the issue didn't list. Studio, the MCP, the CLI, file review and the plugin's Apply all build the tree, so all of them refuse. It takes under 1ms.
- **A doubled or trailing hyphen is no longer refused.** The first cut did, as the issue suggested, and the review found saved brands that had built for months and stopped opening. Their values were right in the token files and the CSS. Only the code syntax was wrong, so `cssNameOf` (`css-name.ts`) now writes it as stock Style Dictionary does. The paste scripts carry any spelling the engine gives them.
- The CLI now builds the tree before it writes, so this reads "the engine refused" and not "could not write". The same two lines are in #6113.
- **Owner decision A on Q6102.1 (2026-12-24).** A saved brand is repaired in `repairStoredBrand`, so Studio, the panel and the plugin's main thread hold the same brand. The repair reads the two token paths out of the build's own refusal, so there is no second list of built-in names, and a clash that depends on another setting (`neutral-subtle` in some brands) is covered. A brand is only built to be asked when a name in it could clash.
- An interactive palette gets a new name and its color keeps its own, so fewer tokens move. Of two names a hyphen apart, the odd one moves.
- Brand-only motion names are left out of the check: those tokens never reach the stylesheet.
- A clash is refused and not solved by renaming `subtle-fill`, which would move guaranteed token names.
- The token check joins names the same way, so `--my-ds-…` is a real token of a brand whose namespace is `my--ds`.
