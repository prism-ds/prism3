## (2026-12-21) — Bridge paste writes each icon's own description (#5174)

Paste wrote the Icon def's shared description on every glyph, so Update file listed each one as due once the
icons were adopted (an unstamped component is never offered a description, so the list appears then). Paste now
writes what Update file expects: each glyph's brief and its `Keywords:` line.

**The cost was measured first, and it is below zero.** The plan for #5123 expected about 6 KB more and a fourth
chunk, counting keywords added on top of the shared text. Replacing the shared text instead, the icon set stays
at 32 emit scripts for all five example briefs and its total falls from 1,303,402 to 1,294,168 bytes. Every
other script is the same length, and #1798's worst unit is unchanged (`code-input`, 32,571 B).

**Where the code is.** `mcp-paste.ts` appends the description write to each icon member's payload and leaves
`description` out of that def's data. `runComponentEmit`, which scrim, spinner and provider-logo also ship, is
unchanged. A glyph with no brief repeats the shared description in its own payload (about 800 bytes each);
none of the core glyphs is in that position.

`test-mcp-paste.ts` runs the emitted icon scripts on the component shim and reads the result two ways: against
`standaloneComponentDescription`, and through Update file's dry run after stamping the components.
