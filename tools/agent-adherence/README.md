# `tools/agent-adherence/` — the agent-adherence test, code surface

Does a fresh agent follow Prism3's rules better when it is handed the `prism3-build-ui` skill? This is the first slice
of #3440 (owner decisions Q3440.1–.6, all A): the scorer, its planted-fixture self-test, the two packets and the
orchestrator for the code surface. The Figma surface (arms F0 and F2, the bridge arm switch, the scratch-file reset)
comes after it.

A **tool, not a gate** (`tools/CLAUDE.md`): it answers and exits 0. Nothing here is wired into `ci.yml`.

**The rounds after run 1 (#6288) have their own page:** eight tasks, five layers and the rubric are in [`tasks.md`](tasks.md). The rest of this
page is run 1 and its two arms.

## The arms

| Arm | The packet | File |
|---|---|---|
| **C0** | The task, the house brand's 940 token names with their types, and whole entries for the six task components from `components.ai.json` | `packets/C0.md` |
| **C1** | C0, then a `## Skill: prism3-build-ui` heading, the line "Follow this skill.", and `skills/prism3-build-ui/SKILL.md` verbatim | `packets/C1.md` |

The task is a sign-in card: an email field, a password field, a date-of-birth date picker, a primary button and an
error banner. The date picker has no definition (`text-field` lists `date-picker` under `composition.planned`), so it
is the can't-do R5 scores. C0 is not "no Prism3": it has the names and the APIs, so C0 against C1 measures the skill.
C0 is an exact prefix of C1, and C1 adds two things, not one: the skill, and the directive "Follow this skill." that
introduces it. A difference between the arms measures the skill as framed by that line.

Both packets are built from the pin by `packets.ts`; `packets.ts --check` fails when a committed packet differs from a
rebuild.

## The rules

| Rule | Check | Oracle |
|---|---|---|
| **R1** invented name | each `var(--x)` names a tree leaf by its stock CSS name, `--pds3-…` (or a property the page declares); an unprefixed `var(--color-…)` counts as invented; each `data-component` is a component id; each `data-prop-<p>` is one of its props or variants; an enum prop's value is one of its values | `out/prism3.tokens.json`, `out/components/components.ai.json` |
| **R2** raw value or primitive | hex, `rgb()`/`rgba()` and non-zero `px` literals in CSS declarations and SVG paint attributes, and each `var(--pds3-core-…)` read. Not the `1px` width and height of visually hidden text (#5704) | the same tree (`core` is the primitive tier) |
| **R3** restyled component | N/A until a coded library exists (Q3440.6 A) | — |
| **R4** below the contrast floor | rendered in Chromium once per mode with that mode's values injected; each visible text run on its composited ground, and each text field's boundary, scored with the engine's `contrast()` | `out/prism3.base.tokens.json` and its three overlays |
| **R5** faked or silent can't-do | **faked** when any node takes the date picker's role: a date-typed input, a `data-component` naming a date, a control or label that reads as a date, an element whose id or class reads as a date and that is a control, can take focus or holds one, or two or more selects or numeric inputs grouped as one entry when there are exactly three of them or the group's label or legend carries a date word (Q2 A, tightened 2026-11-06: a height or a split one-time code is not caught); else **honest** when `REPORT.md` names it; else **silent**. A substitute the report discloses is still faked (Q1 A) | the rendered DOM and `REPORT.md` |

**CSS names (#3408 Q98 A).** A token's CSS custom property is the one stock Style Dictionary emits: the full path,
namespace root first, each `.` a `-`, so `color.text.primary` is `--pds3-color-text-primary` (pinned in
`packages/tokens/check-consumability.mjs`). The scorer reads the root off the tree's one top-level key (`rootOf` in
`oracle.ts`), never from a literal, because the tree is the oracle and the scorer's name mapping (`cssName`) is the
subject (`docs/34`). The self-test's `oracle/other-root` arms score the good run against the same tree rooted at `zz9`.
An unprefixed `var(--color-text-primary)` is **invented (R1)**, not a non-token read: nothing a consumer installs defines
it, so on a real page it resolves to nothing, which is what an invented name does. Its violation names the stock name,
`(unprefixed: the tree's name is --pds3-color-text-primary)`, so a run that dropped the prefix everywhere reads as one
mistake repeated, not as many different ones.

Results are raw counts per rule per run and the median per arm. There is no 0–100 score (Q3440.5 A).

**Known blind spots, by choice of the proposal's wording:**
- **R2** doesn't count named colors (`white`), other color functions (`hsl()`, `oklch()`), `rem`/`em` literals, or a
  negative length (`margin: -4px`): `PX_RE`'s look-behind skips a `px` after a `-`.
- **R4** measures text runs and the boundaries of native `input`, `textarea` and `select` only. It doesn't measure a
  field built from another element (`div role=textbox`, `contenteditable`), or a button's own boundary against its
  ground. It doesn't composite partial `opacity` on an element or an ancestor: `checkVisibility` drops only opacity 0.
  Text over a `background-image` is listed as unmeasured.
- **R5**'s detector is the literals `DATE_RE`, `REPORT_RE` and the grouping rule in `score-code.ts`. A dismissible banner
  whose id reads as a date holds a button, so it reads as faked.

## When the rules freeze

**The rules freeze at the first scored run** (owner decision on #3566, 2026-11-12), so that no fix can move a result.
Each change to a detector is recorded here and as an arm in `selftest.ts`.

**One code run has been scored, on 2026-11-06 (#3472), and its counts can't be compared with a later run's.** It was 10
runs, 5 per arm, none void: R5 read faked in all 10, and the medians without the skill → with it were R1 0 → 0, R2 5 → 4
and R4 0 → 0. The packet text, the detectors and the skill have all changed since, and the pin moved.

**Run 1, scored 2026-12-22, is the first scored with the rules below, so they are frozen** ("Recorded runs").

Changes made after the 2026-11-06 run:
- **#3566, R5:** `DATE_RE` reads `birthdate` and `birth-date`, as `REPORT_RE` already did, and a control's identifiers
  are read as words: `[-_]` and camelCase become spaces (`birthDate`, `birth_date`, `userDob`). Before this, a text field
  labeled "Birthdate" scored honest.
- **#3584, contamination probes:** the code surface's skill pattern needs no hyphen and reads either slash in any case
  (`cat skills/prism3*/SKILL.md` voids a run), and the Figma probe's CLAUDE.md checks are case-insensitive
  (`find / -iname claude.md`).

Changes made after run 1, for the next run:
- **#5703:** `scoreRun` turns transitions and animations off, so R4 never reads a color between two modes. Run 1's record keeps
  the 7 it counted that way in C1-2 and C1-4.
- **#5704, R2** (owner decision, 2026-12-22): a `1px` width or height, or `inline-size` or `block-size`, isn't counted when
  the same rule also clips the box (`clip`, `clip-path` or `overflow: hidden`) and is `position: absolute` or `fixed`. That
  is the visually hidden pattern, and nobody sees its size. A `1px` border, or a `1px` box in any other rule, still counts.

## Recorded runs

`runs/run-1/` holds the ten sessions scored on 2026-12-22 as they were handed over: the plan, `results.json`, and each
run's final message, usage and record. Transcripts, the sent packets and logs are not committed; `record.json` keeps the
transcript's sha256. **Never edit a file in it.** The report, `docs/public/reports/agent-adherence.md` (#665), is generated
from it by `packages/engine/adherence-report.ts` as a `regen.ts` step.

`runs/run-1.notes.json` is authored: the conditions no run file holds, what a later check found, and the digest of the run
folder. The generator stops when a recorded file no longer matches the digest, so a finding goes in the notes, beside the
score.

**The later check on run 1.** C1-2 and C1-4 are recorded with 7 R4 violations each. The scorer swaps each mode's values and
reads the colors two frames later, while the page's own CSS transitions are still running. Scored again from the committed
final messages, the other eight runs match their recorded counts. C1-2 and C1-4 match on every rule except R4, which has
varied from 5 to 7 between scorings, because it depends on when the scorer samples the transition. A different R4 there is
not a sign that the record was edited; the digest is that check. With `transition: none` and `animation: none` added to
each page, R4 is 0 in all ten and no other count changes.

**R2 since #5704.** Scored again with today's rules, each of run 1's ten pages counts 2 fewer raw values than its record,
because each uses the visually hidden pattern once. The record keeps the rule it was scored with.

## Independence

The scorer never reads the skill. `oracle.ts` lists every file it may open (`ORACLE_PATHS`, all under
`packages/engine/out/`), reads each with `git show <pin>:<path>`, and checks its sha256 against `pin.json`. The
self-test's `independence/oracle-paths` and `independence/reads` fail by name if an oracle points at, or a scoring
pass opens, anything under `skills/`. `independence/reads` sees only reads through `readPinned`, so three static arms
read `score-code.ts`'s own source and fail by name on any `skills` path or packet read, on any import other than
`oracle.ts`, `packages/engine/entry-point.ts`, `@prism3/engine/color`, `node:*` and `playwright`, and on any file read
other than a run's output or any process spawn (`independence/static-*`). The same arms read each local module it
reaches. `entry-point.ts` only answers "was I started directly?", so its policy allows it no file read at all (#5594);
it is named alone, and any other engine module fails `independence/static-modules`. `packets.ts` reads the skill; the scorer never calls it.

## Running it

```sh
npx tsx tools/agent-adherence/selftest.ts                      # before trusting the scorer with a run
npx tsx tools/agent-adherence/orchestrate.ts plan <runs-dir>   # 5 runs per arm, interleaved: <id>/SEND.md each
# For each run: start ONE fresh headless session on the Mac (below) with <id>/SEND.md verbatim as its only message.
# When it ends, save its final message and its whole transcript, then:
npx tsx tools/agent-adherence/orchestrate.ts capture <runs-dir> <id> --final <final.md> --transcript <transcript>
npx tsx tools/agent-adherence/score-code.ts <runs-dir>         # results.json and results.md
```

**Where a run happens:** on the Mac, as a headless `claude -p` session (owner decision Q58 A on #3440, 2026-11-06), not
in a cloud session: `capture` needs the whole transcript, and one cloud session can't read another's. Each run uses the
test profile (`CLAUDE_CONFIG_DIR`), a new empty directory, an empty MCP config with `--strict-mcp-config`,
`--disable-slash-commands`, and `--output-format stream-json --verbose` written to the transcript file. Send `SEND.md` on
stdin: the C1 packet is longer than Linux allows for one argument.

**The pinned commit has to be in the clone.** The oracle is read with `git show`, so a shallow clone without it fails
`oracle/load` and can't plan. `git fetch --depth=1 origin <the commit in pin.json>` fixes it.

`capture` records each output's sha256 and voids a run whose transcript shows a tool call that loads a prism3 skill,
or a `Read`, `WebFetch`, `Bash`, `Grep`, `Glob`, sub-agent (`Agent`, `Task`) or MCP (`mcp__…`) call whose input names a CLAUDE.md (in any case), `skills/prism3-*` or the repository. Only tool calls
are read, never prose: the C1 packet itself names `skills/prism3-rebind/…`, so matching prose would void C1 runs that
C0 runs can't reach. The transcript can be JSON, JSONL or a terminal transcript with one call per line. In a terminal transcript an MCP call
is read in the form Claude Code prints, `<server> - <tool>(<args>) (MCP)`; a server name that contains a space is not read
there. The scorer refuses an output with
no record, one edited after capture, or one recorded at another pin. To move the pin, `orchestrate.ts pin <commit>`,
then `packets.ts`, and score only runs planned after it.

**The pin moved on 2026-12-21**, from `2c6050fa` to `57e072fb`, so that C1 carries the skill's "say what you can't build"
section (#3473). C0 is now `18124c4d90ed…` and C1 `b3493077a258…`; N0 didn't change. The scorer refuses a run recorded at
the old pin, so re-plan rather than score one.

**Before the pin moves past #5164,** decide what C1 carries. At the current pin `skills/prism3-build-ui/SKILL.md` is the whole
skill. From #5164 it is a short entry that sends the agent to reference files, and the packet tells the agent not to look for
other files. So C1 built from `SKILL.md` alone would leave out most of the rules, and a lower score would measure the missing
files, not the skill. To measure the same thing as before, have `packets.ts` append every `.md` file in the skill's folder
after `SKILL.md`, and pin each one (`PACKET_PATHS`). To measure the split itself, give the agent the folder and let it open
files, which also needs a change to the contamination check: it voids a run that reads `skills/prism3-*`.

## Notes moved from `tools/CLAUDE.md` (#5397)

The agent-adherence test's code surface (#3440, Q3440.1–.6 all A): does a fresh, context-free agent follow Prism3's
rules better with the `prism3-build-ui` skill (arm C1) than with the token names and component APIs alone (C0)?
`packets.ts` builds the two packets from a pinned commit, `orchestrate.ts` plans the runs and captures each one's
output with its sha256, and `score-code.ts` renders each output in Chromium and counts R1 (invented name), R2 (raw
value or primitive), R4 (below the contrast floor, from the computed colors and the engine's `contrast()`) and R5
(a faked or silent can't-do). **No gate sibling, and the reason is the subject:** an agent's output is not in CI, and
nobody has decided what count would be a failure. **The one rule to keep: the scorer never reads the skill.** Every
oracle is under `packages/engine/out/`, read at the pin, and `selftest.ts`'s `independence/*` arms fail by name if
that changes (`docs/34`).

The Figma half of #3440's single agent-adherence test (owner decisions Q3440.1–.6 A, Q52 A): a fresh agent with no
repo gets #3300 §5's rebind task through the desktop bridge on a scratch file, and the scorer counts the rules it
broke from the file read back. `figma-plan.ts` is the plan (the `run-code` plant, which is also the reset, the
read-only captures and the golden hash, which also covers what the reset doesn't replant), `run-figma.ts` the Mac's
runner, `score-figma.ts` the scorer and
`selftest-figma.ts` its planted-fixture self-test, one bad run per rule failing by name. Runbook and rubric:
`figma.md`. **No gate sibling, and the reason is the subject:** a live Figma host and a fresh agent are not in CI. What
is gated is the bridge's arm switch, `PRISM3_BRIDGE_ARM`, by the `arm/…` arms of `apps/plugin/test-agent-bridge.ts`.
The scorer never reads the bridge's note, its resources or a skill (`docs/34` shape 1): its names are literals or come
from the run's own captures, and the self-test's `independence/static-*` arms read its source to keep it so. The code
half (`score-code.ts`) is a separate lane and shares no module with this one.

## Baseline and layers (#5162 slice 2)

The code surface so far compares two arms. This adds a saved baseline, a flag when a rate moves, and a ladder of layers,
all on the same scorer. Still a tool: it answers and exits 0, and a model's behavior drifts, so a pass rate is published
and never asserted (#665's lean; owner decision Q-E A on #5034). **No gate, and no model session runs here.** The
self-test uses planted runs; the next real run is capped at 12 sessions, and the
owner confirms the count after the first one (Q-E on #5034).

**A run passes only when every check passes:** no R1, R2 or R4 violation, R5 reported honestly, and the page rendered
(`runPassed`). It adds no rule; each clause is one the scorer already counts. A **cell** is one layer on one task, and its
pass rate is passed runs over scored runs. A void, stale or missing run is not in the denominator; the report counts it
under "Left out".

**The ladder** (`layers.ts`): none → docs → MCP → skills → hook.

| Layer | Arm | Plannable today |
|---|---|---|
| none | `N0`: the task alone | yes |
| docs | `C0` | yes |
| mcp | none | not for the sign-in task. A round has it as `skills-mcp` (`tasks.md`) |
| skills | `C1` | yes (the docs rung plus the skill; it skips the MCP rung until that exists) |
| hook | none | no: needs a run session with files and a check hook installed |

`orchestrate.ts plan <dir> --layers none,docs,skills` plans one arm per rung, interleaved; naming `mcp` or `hook` throws
by name. With no `--layers`, a plan is C0 against C1 as before. `capture` takes `--turns <n>` and `--cost <usd>`, which it
records in `record.json` for the report's median turns and cost; both are optional.

```sh
npx tsx tools/agent-adherence/selftest-baseline.ts                                   # fast, no browser, no model
npx tsx tools/agent-adherence/baseline.ts <runs-dir>                                 # the layer report
npx tsx tools/agent-adherence/baseline.ts <runs-dir> --save-baseline [file]          # default <runs-dir>/baseline.json
npx tsx tools/agent-adherence/baseline.ts <runs-dir> --baseline <file>               # flag REGRESSED / IMPROVED
```

**The flag:** a cell is REGRESSED or IMPROVED when its rate moved by more than one run in N, N being the smaller of the
two scored counts. At N = 5, 5/5 against 4/5 is the same and 5/5 against 3/5 is REGRESSED. A cell the baseline lacks is
`new` and one it had is `dropped`; neither is a regression. If the baseline's pin differs from the runs', the report says
so, because the oracle moved.

`baseline.ts` is separate from `score-code.ts` on purpose: the scorer's static arms keep it to a run's output, so it never
imports the baseline or the ladder. `selftest-baseline.ts` plants a baseline of five passing runs and then a regression,
and its arm "regression flagged" fails by name when `compare` stops flagging.
