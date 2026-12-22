## (2026-12-22) — A brand's Arabic type is a mode in Figma: the `scripts` setting (#5510)

**What changed.** `typography.scripts.arabic` gives a brand one `script` collection in Figma, `latin` and `arabic`, that all its text styles bind. Apply Theme and both paste paths write it. `lint-lineheight-bake.ts` now allows a bound line height for such a brand and no other. A brand without the setting, all five committed ones included, emits the same bytes.

**Why / what a diff cannot show.**
- **The layer is a pass over the finished font files**, as the brand layer is (`emit-figma-script.ts`), so Latin is never worked out twice. That is why "Latin doesn't move" holds by construction, and the gate checks it against the committed export instead.
- **Whole pixels came from a live file, not from the plan.** The plan kept fractions. Bound in Figma they moved 21 of 92 styles by 1px, because Figma rounds a percentage line height when it draws.
- **The font trap has three readers, and each failed silently.** Every brand's own faces, a custom mode's own family and a cut's spelling were all found by the `core` name a text style binds. Behind `script` they find nothing and report nothing. `followScripts` hands them the plan read through the aliases.
- **A fourth reader was already blind on `main`.** Since #5679 a family aliases its typeface, so the text-style stage's own cut correction (#1296) read an alias where it wanted a font name and skipped every cut. The variable stage corrects them first, which hid it. It follows the alias now.
- **A `script` row's literal matters although it aliases.** The writer sets the literal before the alias, so a Latin literal in the engine's spelling would be written over a bound style in a font that lacks it.
- **The agent paste's one font script can't hold the layer.** It came to 64,070 characters against a 45,000 ceiling, so the layer has steps of its own. Fonts and cuts share one, or a cut can't be spelled for its font.
- **The style guide draws what it drew before.** Left alone it added seven tables of plumbing and swapped the Text styles columns from desktop and mobile to latin and arabic. Whether it should show Arabic is open.
- **Not built here:** the right-to-left components, the Arabic values in the token files and CSS, and the setting's control in Studio.
