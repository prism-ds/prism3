# tools/file-seed-comparison — engine-only seed vs agent seed (#2075 part 2)

Two ways to turn a file facts report (#2075 part 1) into a starting brand, run over one test set and scored against
one hand-written answer key. A tool, not a gate: it answers and exits 0. The findings are in
`docs/superpowers/2075-seed-comparison-findings.md`; the owner decides from them.

| File | What it is |
|---|---|
| `compare.ts` | The harness. Runs the engine path live, reads the agent fixtures, scores both. |
| `answer-key.json` | The expected seed per row, written by hand, each value citing its source. |
| `agent/<row>.design.md` | The agent path's recorded output for each repo row (procedure below). |
| `snapshots.ts` | Builds the repo rows' snapshots from Figma variable exports already in the repo. |
| `scan-script.ts` | The external rows' capture: `bridge-join`, which joins the slices of the plugin's `scan-facts` run over the desktop bridge (the path that works), and the `use_figma` steps that run part 1's scan in the open file, resumably and in byte-bounded slices, with their join. |
| `scan-runtime.ts` | The host side of the `use_figma` capture, the one module `scan-script.ts` bundles: the plugin's `defs` and `batch` steps (`apps/plugin/src/file-facts-run.ts`) as text. |

```bash
npx tsx tools/file-seed-comparison/compare.ts                    # the scored table
npx tsx tools/file-seed-comparison/compare.ts --json
npx tsx tools/file-seed-comparison/compare.ts --reports <dir>    # also write each row's report (the agent's input)
npx tsx tools/file-seed-comparison/compare.ts --external <dir>   # add the external rows (below)
npx tsx tools/file-seed-comparison/scan-script.ts bridge-join <dir> --out <report.json>   # the bridge capture's slices, joined
npx tsx tools/file-seed-comparison/scan-script.ts selftest       # the use_figma capture, end to end under each cache, against a shim
```

## The test set

| Row | Source | What it exercises |
|---|---|---|
| `reference-brand` | the reference brand's legacy variable export (`reference/`) | a hand-built system whose brand color is not named `primary`, whose actions are near-black |
| `prism2` | Prism 2's variable export (`reference/`) | named brand ramps, three modes, a second brand hue 23° from the first |
| `emission-prism3` | the engine's own Figma emission for the default theme | a Prism3-built file, variables and text styles |
| `emission-aurora` | the same for the maximal example brand | an action color decoupled onto an accent |
| `A`, `B`, `E` | **pending**: non-Prism3 files of kind V (bound to variables or styles: A a library's, B and E their own) | names written by someone other than us |
| `C` | **pending**: a non-Prism3 file of kind R (raw values only) | the usage path, which no repo row reaches |
| `D-whole`, `D-handoff` | **pending**: one non-Prism3 file of kind S (some styles, some raw values), scanned whole and scoped to its handoff page | scope sensitivity |

The external rows are named by corpus letter only, never by the file's name (`docs/superpowers/theme-inference-spike.md`
§5.1 and §5.2 rule 5).

Every repo row is variables (and text styles) with no layers: a variable export has none. **The usage path (raw
fills, fonts, radii and paddings by layer role) is exercised only by the unit tests and the external rows.**

## The agent path, repeatable

The agent sees the report and the skill, nothing else.

1. `npx tsx tools/file-seed-comparison/compare.ts --reports <scratch>/reports` writes each row's report.
2. Copy each report to an anonymous name (`file-a.json`, …) so the file name gives nothing away.
3. Start one fresh agent per report, with no conversation history, and give it this brief. Change only the paths and the id.

   > Write a Prism3 `design.md` seed for the file facts report at `<path>` by following
   > `skills/prism3-theme/SKILL.md`, especially "Starting from a file facts report". Use `id: <file-x>`. Pick primary,
   > an accent (`brandColors` entry named `accent`) only if the file has one, neutral, `typography.families`,
   > `density` and `radiusScale`, with one `#` comment per pick naming the facts behind it. Run the compile loop
   > until it exits 0. Your only evidence is the report: do not read `packages/engine/examples/`,
   > `packages/engine/out/`, `reference/`, `tools/`, `docs/`, `apps/` or `packages/engine/file-seed.ts`, and do not
   > search the repo for names in the report. Write only to `<scratch>`.

4. Copy each result to `agent/<row>.design.md` unedited and re-run `compare.ts`.

Re-recording replaces the fixture. Commit the new fixture alone, so the diff shows what the agent changed. One run
per row is one sample: an agent's output varies between runs, and the findings say so.

## The external rows

These need real Figma files that Prism3 did not build. The procedure below is **read-only**. The reports name
pages, styles and components, so **they stay off the repo**, and only the verdicts go into the findings.

### Capture, on the Mac mini, through the desktop bridge (for the orchestrator to hand over)

**Why the bridge (#2853, measured on the real host).** The `use_figma` capture below can't run there: **nothing
persists between `use_figma` calls.** No global survives from one call to the next, `figma.clientStorage` is not a
supported API in `use_figma` ("getAsync"/"setAsync" is not a supported API), and `new Function` compiles but has
nowhere to keep its result. So every `use_figma` call would carry the about 20,800-character scan, and repeated pastes
of that size got the agent's turn stopped. Through the bridge the scan is already in the plugin: the dev build answers
the agent-link command `scan-facts` (`apps/plugin/src/scan-facts.ts`), and keeps the run in the plugin's memory between
calls, so the agent pastes nothing.

**The limits it keeps.** Each `batch` walks until its budget is spent (`budgetMs`, default 3,000), so no call waits
long and the panel doesn't freeze. Each `slice` is at most `sliceBytes` (default 24,000, at most 40,000) counted at its
widest JSON form. The bridge itself carries up to 64 MiB a message (`MAX_MESSAGE`, `tools/figma-bridge/server.ts`), so
the limit that binds is the MCP client's: the bridge returns the result envelope as pretty JSON text, and Claude Code
warns above 10,000 tokens and saves a result over 25,000 tokens (`MAX_MCP_OUTPUT_TOKENS`) or over 50,000 characters to
a file instead of showing it (https://code.claude.com/docs/en/mcp, "MCP output limits and warnings"). At the default
slice an envelope stays under 25,000 characters; at 40,000 under 50,000 (`apps/plugin/test-scan-facts.ts` measures
both). Those counts are of the text. The bridge also returns the same envelope as `structuredContent`, and if a client
counts both, the worst default envelope is about 35,500 characters (still under 50,000) while a 40,000 slice is about
52,600 (over it, so saved to a file). Keep the default `sliceBytes` unless Mac check 3 shows a 40,000 slice inline.

For each corpus row (`A`, `B`, `C`, `D-whole`, `D-handoff`, `E`; none of them a Prism3 file):

1. **Work on a duplicate of the file only, never the client's original.** A viewer can't run the plugin (its manifest
   is `editorType: ["figma"]`, which needs edit access), so the capture needs a file you can edit. The scan itself
   writes nothing to the file, to plugin data or to `clientStorage` (`apps/plugin/test-scan-facts.ts` runs every op
   under a host that logs any write). The session isn't write-free while it runs: with the link on, the agent link
   writes its `link` record to the file's root shared plugin data (`apps/plugin/src/agent-link.ts`), and each write is
   a change to the file. The bridge has never stored a result in the file (it comes back over the socket). Since #4735
   switching the link off (or closing the plugin) removes the record, so a finished capture leaves no Agent-link key behind
   (`apps/plugin/test-agent-link.ts`, `bridge-read-only`). Switch the link off when the capture is done.
2. **Start the bridge with a save root** (#4753): a private directory `<out>` on the Mac that already exists, given as
   `--save-root <out>` when the bridge is registered (`tools/figma-bridge/README.md`, "Set up"), or as
   `PRISM3_BRIDGE_SAVE_ROOT`. The bridge writes each slice there itself, so the agent never re-emits one. Before
   #4753 the agent saved each slice by writing it out: about 20,000 to 34,000 characters a slice, about 1.5 minutes
   each, and repetitive escaped text (a long CJK name with quotes and backslashes) couldn't be copied reliably.
3. **Run the dev build of the Prism3 plugin in that file, with Agent link on and the bridge connected**
   (`tools/figma-bridge/README.md`, "Use": a development import of `apps/plugin/manifest.json`, freshly built with
   `npm run -w @prism3/plugin build`). `figma_status` reads `connected: true`, and `figma_run {cmd: "status"}` lists
   `scan-facts` among its commands. A release build answers `scan-facts` with `unknown-command`.
4. Make a new, empty directory `<out>/<row>` under the save root, then run the loop, each step one `figma_run` call
   with `cmd: "scan-facts"`:
   - `args: {op: "start", scope: <scope>}`. `scope` is `"file"` (every page), `"selection"` (the selected layers on
     the current page, or the current page when nothing is selected), or an array of Figma ids (`["12:345"]`): page
     ids, or frame and section ids, not both. It returns `result.data.run` (keep it) and `next`. Optional:
     `budgetMs` (100 to 20,000; lower it if a batch is slow), `sliceBytes` (1,000 to 40,000). An id the file doesn't
     hold fails the call by name.
   - While `next` is `batch`: `args: {op: "batch", run}`. Each result names the page (`page` of `pages`, by number),
     the layers walked (`from`, `to` of `total`) and its `ms`.
   - When `next` is `slice`: `args: {op: "slice", run, k: 0}` with `saveTo: "<row>/slice-000.json"` (beside `cmd`
     and `args`, not inside `args`), then `k: 1, 2, …` with `slice-001.json`, `slice-002.json`, …, up to
     `fields.slices - 1`. Each call answers only the short envelope: check `ok` is true and `fields.slice` is `k`. A
     call refused because the file exists means the directory isn't new: start again in a new one. Don't pass
     `overwrite`.
   - Last: `args: {op: "clear", run}`.
   **Don't edit the file, and don't close or reload the plugin, between the calls of one run.** A page whose
   top-level layers changed between two of its batches is refused, and a plugin closed or reloaded loses the run
   (the next call says there is no run with that id): start again in a new directory.
5. `npx tsx tools/file-seed-comparison/scan-script.ts bridge-join <out>/<row> --out <out>/<row>.report.json`. It checks
   that the slices are one run's, none missing or repeated, and that the joined text matches its stated length and
   hash, and refuses (exit 1) otherwise. The joined text is the one-pass `scanOpenFile` report of the same file, byte
   for byte. It reads the files the bridge saved exactly as it read slices saved by hand.
6. Note, per row, whether the file has local variables, and the report's `scope` and `coverage` lines. The report
   carries `inventory` (one row per top-level frame, section or component set in scope), so no separate inventory
   call is needed. Return the `<row>.report.json` files over a private channel, never a commit, a PR, an issue or a
   comment.

### The `use_figma` capture (not viable on the real host; kept for reference and the self-test)

The steps below run the same scan as printed `use_figma` scripts, built for a host that keeps state between calls.
The real host keeps none (above), so every step would carry the bundle; `scan-script.ts selftest` still runs them
against a shim, and their `defs` and `batch` steps are the plugin's own (`apps/plugin/src/file-facts-run.ts`), the
same code `scan-facts` runs.


**The host's limits, as measured on the real host (#2853):** each `use_figma` call has an **execution deadline** (a
whole-file scan of a large file died on its first call: "the plugin ran past its execution deadline"; its length was
not measured, and every `batch` result now reports its own `ms`), and a **return cap of 48,000 bytes** ("Return value
exceeds the 48000-byte limit"). Repeated pastes of the ~30,000-character bundle also stopped the agent's turn
mid-paste. The capture is built around all three: every call does one short step, every return is cut by bytes, and
the bundle is pasted once wherever the host keeps state between calls.

For each corpus row (`A`, `B`, `C`, `D-whole`, `D-handoff`, `E`; none of them a Prism3 file):

1. **Open the file in Figma as a viewer, or on a duplicate.** The scan writes nothing to the file (part 1's plugin suite
   runs it under a write-logging shim and fails on any write), but a duplicate keeps the original out of reach anyway.
   No plugin needs to be running.
2. In this checkout on the Mac, start a run in a new, empty, private directory:
   `npx tsx tools/file-seed-comparison/scan-script.ts start <out>/<row> --scope <scope>`. `--scope` is required (#2853 Q5 A):
   - `file`: every page, the whole-file report.
   - `selection`: the layers selected on the current page, or the current page when nothing is selected (Q1 A).
   - `<id>[,<id>…]`: the named pages, or the named frames or sections, as Figma ids (`12:345`). Pages or layers,
     not both. An id the file does not hold fails the `defs` call by name.

   Options: `--budget <ms>` (default 3000), how long a `batch` call walks before it stops and hands back; lower it if a
   batch still hits the deadline. `--cache none` keeps the run off `figma.clientStorage` and globals altogether (no
   probe, no install, no clear): every step then carries the bundle, and every later slice reruns its step.
3. Loop:
   - `npx tsx tools/file-seed-comparison/scan-script.ts next <out>/<row> > <out>/<row>/script.js`. It prints, on stderr,
     what the step is and the file to save its result as (`<out>/<row>/000.json`, `001.json`, …).
   - Run `script.js` as one `use_figma` call against the file. Save the returned value, unedited, under that name.
   - Repeat until `next` says `done`. Each later script is under about 2,000 characters (a layer scope naming many
     layers makes its `batch` scripts longer), except the bundle's one paste (the `install` step, about 20,800
     characters), or, under `--cache none`, every `defs` and `batch` step.
   - **If the probes find nothing persists** (Figma's own guidance predicts this), there is no `install`: every `defs`
     and `batch` call carries the about-20,800-character bundle, and every later slice reruns its step. That is
     expected, not a failure: keep looping, and note it in the capture record. Stop and report only if a paste of
     that size is refused or stops the turn.

   The steps, in order: two `probe` calls (does a global or `figma.clientStorage` survive from one call to the next?),
   one `install` when something does, one `defs` (the scope, the plan and the definitions; `--scope file`, or a list
   of page ids only, loads no page, while a list naming a layer loads every page, since a layer can sit on any), then `batch` calls page by page, each walking that page's top-level layers until the budget is spent, then
   `read` calls for the slices of any text longer than one return, and a final `clear` that removes everything the
   run kept on the host. **Don't edit the file between calls.** If a step reports the cache missing (the host
   dropped it), `next` reinstalls or recomputes on its own: just keep looping. After a second miss of the same kind it
   stops using that cache for the rest of the run, and says so on stderr (`note: …`); the later calls then carry the
   bundle, or rerun their step, as if nothing persisted.

   **Known limit: the `clientStorage` quota.** Figma's plugin docs give each plugin 5 MB of `clientStorage`
   (https://developers.figma.com/docs/plugins/api/figma-clientStorage/). Whether `use_figma` scripts get the same
   quota is unconfirmed. The run keeps the bundle and one step's text at a time (each step deletes the text before
   it), so it stays far under 5 MB unless one step's text is itself huge. A write over the quota fails the call with
   an error rather than a `miss`: if that happens, note it, then start again in a new directory with `--cache none`.
4. `npx tsx tools/file-seed-comparison/scan-script.ts join <out>/<row> --out <out>/<row>.report.json`. It checks every
   text against its length and hash and every page's batches against its layers, and refuses (exit 1) otherwise. If it
   refuses, start again in a new directory.
5. Note, per row, whether the file has local variables, and the report's `scope` and `coverage` lines. Since
   `prism3-file-facts/0.2` the report also carries `inventory`: one row per top-level frame, section or component set
   in scope (geometry, background, explicit variable modes, a structural fingerprint, counts, families and top
   fills), so no separate inventory call is needed. Return the `<row>.report.json` files over a private channel,
   never a commit, a PR, an issue or a comment.

The scripts run no network call and call no method that changes a node, a variable or a style. They write only the
run's cache, which is not the file: a global in the host's memory, or `p3ff/…` keys in `figma.clientStorage` (per
user and per plugin, on the host's side), and `clear` removes both. Never run them with the agent link's write
commands, and never against the master file or the template file.

### Score, off the repo

In a private directory `<ext>`:

- `<row>.report.json` for each captured row.
- `answer-key.json` in this directory's shape, for those rows. It's written by hand from what the file's owner says
  the brand is (brand guidelines, the designer), **before** either path's output is read.
- `agent/<row>.design.md`, recorded by the agent procedure above.

Every row here is named by its corpus letter, the same name in all three places: `answer-key.json`'s `rows` key,
`<row>.report.json` and `agent/<row>.design.md`. Then `npx tsx tools/file-seed-comparison/compare.ts --external <ext>`.
A key row or report that names no pending row of the committed `answer-key.json` stops the run (exit 1) and names it,
rather than scoring as nothing (#2853 Q-SC3 A). Copy the verdicts only (no colors, fonts or names) into the findings'
external table.

## Scoring

- **Primary and accent**: ΔE in OKLab (the OKLCH distance) and the hue gap. `match` ≤ 0.03; `close` ≤ 0.10 or the
  same hue family (≤ 15°, both chromatic); else `miss`. No accent in the key: a pick is `extra`.
- **Families**: display and body, each `match` on the name.
- **Density**: `match` when equal.
- **Radius**: the nearest engine stop (sharp 0, modest 0.5, standard 1, soft 1.5, round 2); `match` when equal.
- **Action palette** (owner decision Q-BK7 A): `primary`, `accent` or `neutral`, `primary` when the seed leaves
  `actionPalette` unset; `match` when equal.

The agent's design.md is read through the engine's parser and the CLI's vocabulary resolution, so a lever set by a
word (`radiusScale: soft`, `personality`) is scored as the engine reads it.

## Notes moved from `tools/CLAUDE.md` (#5397)

#2075 part 2 (Q-FS1 A): turns one file facts report into a starting brand two ways and scores both against
`answer-key.json`, which is written by hand from the sources each value cites. The engine path, `file-seed.ts`, runs
live. The agent path is `agent/<row>.design.md`, recorded by a fresh agent that saw only the report and the
`prism3-theme` skill, so the comparison re-runs without an agent. The external rows are captured through the desktop
bridge: the plugin's dev build answers `scan-facts` (`apps/plugin/src/scan-facts.ts`), which runs part 1's own adapter
and the engine's resumable scan page by page, keeps the run in the plugin's memory, and returns the report in
byte-bounded slices that `scan-script.ts bridge-join` joins (#2853). Its gate is `apps/plugin/test-scan-facts.ts`, an
arm of the plugin's `test` step. `scan-script.ts`'s printed `use_figma` steps (`start`, `next`, `join`) stay as a
reference: the real host keeps no state between `use_figma` calls (no global, no `clientStorage`), so each would carry
the whole bundle, and repeated pastes that size got the agent's turn stopped. `selftest` runs whole
captures against a shim under each cache the probe can pick and checks that the joined report equals the one-pass
`scanOpenFile`, byte for byte; the merge it relies on is gated in `test.ts`'s `#2853 resumable scan` arms. **The rule its tests keep:** a byte-cap arm measures with Node's encoder, never with the
script's own counter or guard, or a mis-count would pass its own check. **No gate sibling, and the
reason is the subject:** the question is which path to build on, the owner answers it from the findings
(`docs/superpowers/2075-seed-comparison-findings.md`), and nobody has decided what score would be a failure. The
interpreter's own behavior *is* gated, in `test.ts`'s `#2075 seed` arms. **The one rule to keep:** external reports
name a client's pages, styles and components, so they and their keys stay off the repo, and only verdicts come back.
