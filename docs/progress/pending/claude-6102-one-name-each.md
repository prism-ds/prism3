## (2026-12-23) — No two tokens share a CSS name (#6102)

**What changed.** `buildTree` refuses a tree in which two token paths join to one custom property, naming the property and both tokens. The namespace, and color, interactive palette, gradient, curve and brand-only motion names, take single hyphens only and can't end in one. The schema says the same for the first three, and Studio's namespace field checks the same rule.

**Why / what a diff cannot show.**
- The check reads the finished tree, not the names. The issue asked for it in `brandTheme`, which knows the names but not the paths. A brand curve named `role-enter` clashes with `motion.easing-role.enter`, a way in the issue didn't list. Studio, the MCP, the CLI, file review and the plugin's Apply all build the tree, so all of them refuse. It takes under 1ms.
- Hyphens are refused, not collapsed. Stock Style Dictionary writes `a--b` as `a-b`. Figma's code syntax, the paste scripts and the token check each join the name as it is, so collapsing would have to be repeated in all of them.
- The CLI now builds the tree before it writes, so this reads "the engine refused" and not "could not write". The same two lines are in #6113.
- A clash is refused and not solved by renaming `subtle-fill`, which would move guaranteed token names.
