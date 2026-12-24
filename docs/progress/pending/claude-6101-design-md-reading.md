## (2026-12-23) — A slip in a design.md is said, not built (#6101, #6109)

**What changed.** The `design.md` parser opens a quote only where a key or value starts, and refuses what it can't read to the end inside `{ }` or `[ ]`, by line. A standard brief's unused colors and unread top-level keys are named.

**Why / what a diff cannot show.**
- One walk over a line (`walkLine`) now decides what is quoted for comments and for the `key:` colon. The two copies it replaces each took any `'` as an opening quote.
- **Measured against `js-yaml`, a stock reader**, on 40,000 generated documents with slips planted in about a third. Every document both accept reads the same, but for a colon with no space after it. `c:0.5` is read as a key and value here on purpose, and a list item such as `- https://a.b/c` as a key named `https`, both as before. This parser still accepts a one-line block value a YAML reader refuses, such as `"Tide" x`. It keeps the text as written, quotes included, so nothing is lost and it is left alone.
- A value spread over lines is the likeliest slip. Its refusal says to keep the whole value on one line, wherever the first line breaks.
- Two refusals go past the issue's list, for the same harm: a missing comma (`{ display: Inter body: Georgia }` built a font named `Inter body: Georgia`) and a quote that never closes, which swallowed the keys after it. A comma after the last item is accepted, as YAML accepts it. It used to add an empty item.
- **The defaults the issue recommends are the ones built.** An unused color warns and builds. `danger` isn't read as `error`; the line says to rename it. An engine setting at the top level warns. Only a color name this format reads, given in two cases, is refused: two spellings of an unused color change nothing, so that file still loads.
- Unused colors are listed by the CLI alone. The MCP and the fidelity report already carry the whole classification log, and `ref-standard`'s committed report doesn't move.
