## (2026-12-24) — An override on a misspelled color is refused, not imported and dropped (#6376)

**What was wrong.** `overrides.light.text.primry` built, because the engine skips an override on a name it has no color for,
and the schema left `overrides` open. The CLI, the MCP and Studio's import all took it, and it did nothing.

**Where the list of names comes from.** Not a table: which colors a brand has depends on its settings (an extra button color,
the outline's hover). `override-names.ts` builds the brand without its overrides and reads the names off the result, so a new
color needs no edit here. It costs one more build, only for a brand that has overrides.

**What still opens.** `brandTheme` leaves an unknown name alone, so a brand already stored in a file opens as it did. The
names are asked where a brief is read: `validateBrandInput` (CLI, MCP) and Studio's import.

**The trap.** A color's name has dots in it, so it is one key in the file and three names in a message. `errorLine` read one
name a key and pointed at the mode's line; it now takes as many names as the line's key spells.
