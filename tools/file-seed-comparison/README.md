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
| `scan-script.ts` | The external rows' capture: the `use_figma` steps that run part 1's scan in the open file, resumably and in byte-bounded slices, and the join. |
| `scan-runtime.ts` | The host side of the capture, the one module `scan-script.ts` bundles: the `defs` and `batch` steps. |

```bash
npx tsx tools/file-seed-comparison/compare.ts                    # the scored table
npx tsx tools/file-seed-comparison/compare.ts --json
npx tsx tools/file-seed-comparison/compare.ts --reports <dir>    # also write each row's report (the agent's input)
npx tsx tools/file-seed-comparison/compare.ts --external <dir>   # add the external rows (below)
npx tsx tools/file-seed-comparison/scan-script.ts selftest       # the capture, end to end under each cache, against a shim
```

## The test set

| Row | Source | What it exercises |
|---|---|---|
| `reference-brand` | the reference brand's legacy variable export (`reference/`) | a hand-built system whose brand color is not named `primary`, whose actions are near-black |
| `prism2` | Prism 2's variable export (`reference/`) | named brand ramps, three modes, a second brand hue 23° from the first |
| `emission-prism3` | the engine's own Figma emission for the default theme | a Prism3-built file, variables and text styles |
| `emission-aurora` | the same for the maximal example brand | an action color decoupled onto an accent |
| `external-variables-1…3` | **pending**: non-Prism3 files with variables | names written by someone other than us |
| `external-raw-1…3` | **pending**: non-Prism3 files with no variables | the usage path, which no repo row reaches |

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

### Capture, on the Mac mini (for the orchestrator to hand over)

**The host's limits, as measured on the real host (#2853):** each `use_figma` call has an **execution deadline** (a
whole-file scan of a large file died on its first call: "the plugin ran past its execution deadline"; its length was
not measured, and every `batch` result now reports its own `ms`), and a **return cap of 48,000 bytes** ("Return value
exceeds the 48000-byte limit"). Repeated pastes of the ~30,000-character bundle also stopped the agent's turn
mid-paste. The capture is built around all three: every call does one short step, every return is cut by bytes, and
the bundle is pasted once wherever the host keeps state between calls.

For each file (three with local variables, three with none; none of them a Prism3 file):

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
     layers makes its `batch` scripts longer), except the bundle's one paste (the `install` step, about 20,600
     characters), or, under `--cache none`, every `defs` and `batch` step.
   - **If the probes find nothing persists** (Figma's own guidance predicts this), there is no `install`: every `defs`
     and `batch` call carries the about-20,600-character bundle, and every later slice reruns its step. That is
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

Then `npx tsx tools/file-seed-comparison/compare.ts --external <ext>`. Copy the verdicts only (no colors, fonts or
names) into the findings' external table.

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
