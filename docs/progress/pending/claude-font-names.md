## (2026-12-23) — Font names are checked before they reach an export

**What changed.** A font name is checked wherever a brand sets one: a category's stack, a mode's, the typeface library, a script's font and a face pin. A few characters no font name uses are refused, in the engine and in the published schema (`packages/engine/font-name.ts`). Both CSS writers now write any name as one quoted value. A gradient's `kind`, `shape` and `interpolation` take only their listed values, and no description can end the CSS comment it is written in.

**Why / what a diff cannot show.**
- **Some real names were broken before this.** Stock Style Dictionary quotes a name only when it has a space, so "3270", "Jost*" and "Yikes!" came out bare, which isn't valid CSS. The web token file now holds those names already quoted, which Style Dictionary passes through. Plain names are unchanged, so no committed artifact moves.
- **The writers don't rely on the check.** `mcp-test.ts` gives both of them text the check refuses, and it reads back whole through Lightning CSS, the parser Tailwind ships.
- **A double quote is refused.** No name in the real-name list has one, and a tool that reads the plain token file writes it unescaped. An apostrophe is fine.
- **The refusal wording is DRAFT**, for the owner.
