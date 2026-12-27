## (2026-12-24) — A brand's Arabic type reaches the token files and CSS (#5510 PR 8)

**What changed.** `lang="ar"` turns a brand's Arabic type on in the token CSS (owner decision Q-RC12 A), and the token files
gain an Arabic overlay. Figma and code read one set of rules, `script-type.ts`.

**Why the CSS carries both scripts in every block.** A custom property is inherited, so a language and a theme set on different
elements each undo the other. Writing a rule for each pairing means one per script, theme, brand, phone size and system
setting, and "which is nearest" can't be said without `@scope`. Instead each block that sets the type sets it for both scripts
under the build's own names, and one rule each way points the real names at one of them. The nearest theme, brand and width
then decide both, with no rule of their own. The cost is size: about 20% more CSS, for a brand with Arabic only.

**English inside Arabic needs the second rule.** It inherits the Arabic type otherwise.

**Letter spacing is in it too.** CSS's `font` can't hold it, so an app sets it from its role, and a heading's negative spacing
would break Arabic's joined letters. So the roles are 0 in Arabic, beside the styles.

**A weight is a number, never its role.** A mode that makes a role heavier would take Arabic with it, which #5888 leaves open.

**Not in it:** the `line-box` sizes beside label, caption and body styles stay at the Latin line, as they do in Figma.
