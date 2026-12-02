## (2026-12-02) — The CLI paste path writes each variable's code syntax, as Apply Theme does (#4741)

#4667 gave every emitted Figma variable with a shipped CSS property a WEB code syntax, and taught Apply Theme to write
it. The CLI paste path, `packages/engine/materialise-to-figma.ts`, prints its own plugin JS and never called
`setVariableCodeSyntax`. So the same brand pasted over MCP gave Figma's own MCP each variable's path as a CSS
variable no stylesheet defines. The data was already on the write-plan rows. The payloads just dropped it.

### The change

- **Every variable pass writes it**: `palette`, `color-create`, `dims-create`, `font-vars` and `motion-vars`. Each
  row carries one more field, and `stampCS` (in the shared `PRELUDE`) writes it with `writeCodeSyntax`'s rules. It
  writes only when the row has one and the variable doesn't already hold it. It never clears one, so a designer's
  code syntax on an unshipped variable is left alone. It never touches the description. A host refusal goes in
  `misses` as `code syntax <name>` and the pass carries on. Each pass also reports `codeSyntax`, the number of writes
  the host took (#4784).
- **New suite `apps/plugin/test-paste-code-syntax.ts`** (floor 13). It runs the real payloads in `file-shim.ts`.

### Why these choices

- **One source of truth.** The payload reads `row.codeSyntax` off the plan that `code-syntax.ts` → the emitters →
  `write-plan.ts` already produce. Nothing in the materialiser decides which variable gets a name.
- **A one-byte flag, not the whole string.** Carrying `var(--…)` in full cost ~40 bytes a row. That put the
  unchunked `palette` pass for the house brand at 39,744 B, 88% of the 45,000 ceiling. Instead the row carries `1`
  when the plan's string equals the name spelled back (`/` → `-` in `var(--…)`), and the full string otherwise.
  That choice is made in Node against the plan, so the encoding stays lossless. It's the same transport trick
  `mcp-steps.ts` uses for its `codeSyntax` column.
- **Budget.** No pass on any committed brand changes its chunk count. The largest unchunked payload is now the house
  brand's `palette` at 32,005 B, which leaves 12,995 B under the 45,000 ceiling (it was 31,295). That is also the
  largest growth, +710 B; `motion-vars` grew about +540 B. Each `color-create` chunk still packs to `COLOR_CHUNK_BYTES`.
- **The expected side.** The literal arm types the house brand's counts (857 variables, 815 stamped, and the 42 with
  no shipped name, by family: 3 grid, 14 font style, 21 fluid font, 4 springs) and eight names. The agreement arm
  runs Apply Theme's executors over the same plans for all five committed brands. It reads the expected value from
  the plugin's file, never from the paste payloads.

### Trap for whoever re-verifies

The agreement arm passes when both paths write nothing. The `stamped > 0` clause and the literal arm are what stop
that. If you drop the literal arm, a regression that removes code syntax from both executors would go green here.
`test-readback-parity.ts`'s `withWeb > 0` would still catch it, though.
