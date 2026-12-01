## (2026-11-30) — Figma variables carry their shipped CSS name as code syntax (#4667)

An agent reading a Prism3 file through Figma's own MCP (`get_variable_defs`, `get_design_context`) got each variable's Figma path rendered as a CSS variable that no stylesheet defines, because nothing set a variable's code syntax. Every emitted variable whose token the shippable CSS declares now carries `{ WEB: "var(--pds3-…)" }`, and Apply Theme writes it with `setVariableCodeSyntax`. Set up file creates no variables, so it has nothing to write.

### Where the name comes from

`code-syntax.ts` takes the set of DTCG paths the shippable CSS is built from: the leaves of the base projection (`buildBase`, whose leaves are the web base's) and the CSS-only source (`buildCssOnly`). A Figma variable is named by its DTCG path with `/` for `.`, and stock Style Dictionary names a property by the same path with `-`. So a variable has a shipped name exactly when its path is one of those leaves. Each Figma builder stamps its files on the way out (`withCodeSyntax`), so the committed emission, the write plans and the plugin all carry the same value. The set is computed once per tree, so the plans that share one tree (#4230) project it once.

### What is not stamped, and why it is a question

42 of the house brand's 857 variables have no shipped property, in four families: the font cut names Figma text styles bind (`core/font/style/*`, CSS writes weight and style apart), the layout grid's three per-mode variables (the CSS spells `--pds3-grid-<bp>-columns`), the four springs (CSS splits each into `-easing-` and `-duration-`), and the fluid font sizes (the CSS ships the typography composite). Naming any of them is the owner's call, so they carry none and are listed in the gate.

### What gates it

`packages/tokens/check-code-syntax.mjs`, chained into `check:package`, builds the real shippable CSS with `sd.ship.mjs` and reads the committed emission. It writes the Figma-to-CSS spelling out itself, as `check-package.mjs` does for the contract, so the engine's join and the gate's are two spellings of one rule. Every variable whose property the CSS declares must carry exactly that property, every code syntax must name a declared property, and every variable without one must be on the owner's list (and every list entry must still match). `test:readback-parity` gains a CODE SYNTAX arm: Apply Theme's file, exported by TokenPress from the shim, carries the emission's code syntax leaf by leaf, and at least one. The file shim models `codeSyntax` as readonly and `setVariableCodeSyntax` as the only write.

### Descriptions stay as they were

The owner's decision on #4667 (2026-11-30) puts the code name in the code syntax field and never in a description. Two arms hold it. `check-code-syntax.mjs` [DESCRIPTION] reads every brand's emission, 9,049 variables in five brands, and fails when a description carries its own variable's code name, spelled out by the gate or as the stamp wrote it. `test:readback-parity` gains a `description (#4667)` arm that reads the same rule off the file Apply Theme leaves. Both are properties, not diffs. A diff against the merge base would protect only until this merges, and a pin of every description would need re-accepting whenever one is reworded. The readback DESCRIPTION arm does not cover this case: an engine that appended the name and regenerated would move both of its sides together. A one-off comparison with the merge base's emission confirms this change moves no description.

### A refused code syntax write is a miss, not a stop

The write is metadata, so the executor guards it as it guards a refused value (#680). A host refusal on any variable type is recorded in that executor's `misses` by the variable's name, and Apply Theme goes on. The host's message is left out because the guard runs inside the MCP paste path's motion script, which sits within a few characters of its 45,000 ceiling, and the message would cost 14 more. The pre-flight suite's shim can refuse the write on one type. When it refuses on EASING, the apply still completes, each of the 27 refusals is named, and every other variable, TIMING included, still carries its code syntax.

### The MCP paste path, which nearly did not fit

The MCP paste path runs the plugin's executors from scripts held under a 45,000-character ceiling, and spelling the code syntax out on every row put the font script (45,377) and the motion scripts (47,582) over it, scripts that cannot be split. Two things made it fit. Every plan row carries the key, `null` when the token has none, because the columnar transport (`pack` in `mcp-steps.ts`) compacts only rows that share one key list. And when every row's value is either `null` or the row's own name with `-` for `/`, the column is dropped and `$c` records its position and the `null` rows; `unpack` spells the value again from the name. Any other value keeps the column, so the encoding stays lossless, and `test-mcp-paste.ts`'s round trip holds it. The scripts' runtime grew by about 150 characters, so the slicing section's lowered fixture ceiling moves from 31,000 to 31,500, as it moved for #1909 and #1904. The largest real scripts sit between 44,973 and 44,986.

Six offline suites model the host's variable with their own class; each gains the readonly `codeSyntax` and `setVariableCodeSyntax`. The pre-flight suite counts the write as a write, so its unguarded control still sees the partial apply.

### Not done here

The CLI paste path (`materialise-to-figma.ts`) does not write code syntax. Its payloads are packed against byte budgets, so it is filed as its own issue, #4741. The MCP paste path runs the plugin's executors and writes it.
