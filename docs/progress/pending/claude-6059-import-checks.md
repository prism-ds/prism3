## (2026-12-23) — A misspelled setting in a design.md is refused with its line, not imported and dropped (#6059)

**What was wrong.** Studio asked the engine only whether a brief builds. `densty: compact` built, so it imported and did
nothing. The design.md reader also dropped any text after a closing brace, for the CLI and the MCP server too.

**What was measured.** With the type check of every field already on `main`, each name, choice and limit in the schema was
given a wrong value. The engine still took an unknown name in 48 places, a misspelled choice in 5 fields, and numbers past
their limits in about 20. That list is the whole of what the new check adds.

**One table, two readings.** `brand-shape.ts` already named most fields for their types, so the names, choices and limits
went into it. `assertBrandTypes` still leaves an unknown name alone, because a brand a later build saved has to open.
`assertBrandSettings` refuses it, and only an import asks. Bundling the schema itself cost about 4 KB gzip before any
code to read it; this costs under 1 KB.

**The line.** `errorLine` followed a dotted path and stopped at a list, so `gradients[0].stops[1].position` had no line. It
now counts the entries of a list.

**The trap.** `test.ts` holds the table to the schema both ways: a made-up name must be refused, and every listed name known.
A new field in the schema fails `brand settings/known` until it is in the table.
