## (2026-12-23) — Badge says to set emphasis to bold before picking count or dot (#5483)

**What changed.** One sentence at the end of Badge's `ai.whenToUse`, so it reaches the Figma description, the Badge page
and `components.ai.json`. The owner chose it on #5483 (question 5 A) over adding subtle counts or splitting Badge.

**Why / what a diff cannot show.**

- **The dead end.** The default Badge is `subtle`, and count and dot exist only in `bold`, so picking `count` lands on no
  variant. The component audit met Figma's refusal in a real file on 2026-12-23.
- **It names no tool.** The text also ships on the page and in `components.ai.json`, where `lint-tool-neutral-prose` refuses
  "Figma" (#2411), so the sentence states a fact that holds in code too.
- **From other starting points** (`small`, `inline`) more has to change first. The sentence covers the default only.
- **Existing files.** Update file writes the new description on a Badge whose description is still Prism3's. No variant is
  redrawn.
