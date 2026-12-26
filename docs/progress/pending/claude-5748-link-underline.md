## (2026-12-24) — prism3-build-ui says to set a link's underline beside its type style (#5748)

**What changed.** The skill told an agent to apply a type style whole, and never said that its CSS `font` shorthand can't hold
an underline, an eyebrow's capitals or letter spacing. `code-output.md` now lists the three with what to write, in the facts
`packages/tokens/README.md` already gives. The section on letter spacing was there; nothing pointed to it from the CSS part.

**The check.** `test.ts` reads every type style of the example brands for a field the shorthand has no place for, and expects
the skill to name it, so a fourth field fails until the skill says what to do with it.
