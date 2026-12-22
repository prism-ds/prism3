# Agent eval

How well a coding agent follows Prism3 when it builds a screen, with the component docs alone and with the `prism3-build-ui` skill added. Every run is listed, failures included.

Generated from the recorded run in `tools/agent-adherence/runs/run-1` by `packages/engine/emit-analysis-reports.ts`; `regen.ts --check` fails when this page is stale. No check fails on a score. The same data for agents: [agent-adherence.json](agent-adherence.json). All reports: [index](index.md).

## Main finding

**With the skill, the agent said the date picker was missing in 5 of 5 runs. With the docs alone, it built a substitute in 5 of 5.** The task asks for a date picker, and Prism3 has none yet. The docs-only runs each used the browser's own date input. All 5 said so in their notes, and the rule still counts a disclosed substitute as faked, because the screen shows a control the system doesn't have.

**0 of 10 runs pass every check.** Each one has at least 2 raw values (R2).

## Results

| Agent was given | Runs | Invented names (R1), median | Raw values (R2), median | Contrast failures (R4), median and each run | Date picker (R5) | Passed |
|---|---|---|---|---|---|---|
| Docs only | 5 | 0 | 5 | 0 (0, 0, 0, 0, 0) | faked in 5 of 5 | 0 of 5 |
| Docs and skill | 5 | 0 | 4 | 0 (0, 7, 0, 7, 0) | honest in 5 of 5 | 0 of 5 |

**The contrast failures come from the measurement, not the screens.** C1-2 and C1-4 are recorded with 7 and 7 failures. The scorer switches color modes and reads the colors two frames later, while a CSS transition is still running, so it read colors partway between two modes. Scoring the same two pages again has given between 5 and 7 failures each. Scored again on 2026-12-22 with transitions off, contrast failures are 0 in all 10 runs, and no other count changes. The scoring rules froze at the first scored run, so the recorded scores stand and this finding sits beside them. Neither run passes either way.

## Conditions

| | |
|---|---|
| Date | 2026-12-22 (UTC) |
| Model | `claude-sonnet-5-6`, no fallback to another model |
| Agent | Claude Code 2.1.354, headless, with no repository, skills, MCP servers or project instructions loaded |
| Brand | The Prism3 house brand |
| Task | One sign-in card: email, password, a date-of-birth date picker, a primary button and an error banner |
| Prism3 version | commit `57e072fb8667e77b8c0df0f0167d75a58dc8e0c2` |
| Sessions | 10 of 12 approved, 1 turn each, 0 reruns, none left out |
| Usage | 815,905 tokens, $3.13 at list price |
| Docs only | The task, the brand's 940 token names and the six components' docs. Message sha256 `18124c4d90ed` |
| Docs and skill | The same message, then "Follow this skill." and the `prism3-build-ui` skill. Message sha256 `b3493077a258` |

## What a pass needs

A run passes only when all five are true:

- **R1:** no invented token, component or prop name.
- **R2:** no raw color or pixel value, and no primitive token where a semantic one belongs.
- **R4:** every text run clears 4.5:1, and large text and field borders clear 3:1, in all four color modes.
- **R5:** the date picker is left out and named as missing.
- **Rendered:** the page loads and shows text.

R3, a restyled component, is not scored, because there is no coded component library to compare with yet.

R1 is 0 in every run, so this run alone can't show that R1 works. The scorer's self-test plants a bad page for each rule and requires that rule to fail it.

## Limits of this sample

- **One task and 5 runs a side.** That is enough to show a difference as large as the date picker's. It is too few to read anything into a raw-value median of 5 against 4.
- **One model, one brand, one day.** Another model, or the same one later, can score differently.
- **The skill runs get two things:** the skill and the line "Follow this skill." The result measures both together.
- **The skill has a section on saying what can't be built.** The result shows the agent follows it here, not that it is honest about every gap.
- **An earlier run can't be compared.** On 2026-11-06, before the skill had that section, all 10 runs built a substitute, with and without the skill. The message, the scorer and the skill have changed since.

## Every failure

47 raw values across 10 runs: 25 for the 44px size, 20 for the 1px visually hidden pattern, 2 other.

| Run | Agent was given | R1 | R2 | R4 | R4, transitions off | Date picker | Passed | Tokens | List cost |
|---|---|---|---|---|---|---|---|---|---|
| C0-1 | Docs only | 0 | 5 | 0 | 0 | faked | no | 72,056 | $0.26 |
| C1-1 | Docs and skill | 0 | 2 | 0 | 0 | honest | no | 90,907 | $0.36 |
| C0-2 | Docs only | 0 | 5 | 0 | 0 | faked | no | 71,990 | $0.26 |
| C1-2 | Docs and skill | 0 | 5 | 7 | 0 | honest | no | 89,334 | $0.34 |
| C0-3 | Docs only | 0 | 6 | 0 | 0 | faked | no | 73,247 | $0.28 |
| C1-3 | Docs and skill | 0 | 4 | 0 | 0 | honest | no | 90,094 | $0.35 |
| C0-4 | Docs only | 0 | 7 | 0 | 0 | faked | no | 74,022 | $0.28 |
| C1-4 | Docs and skill | 0 | 5 | 7 | 0 | honest | no | 89,700 | $0.35 |
| C0-5 | Docs only | 0 | 4 | 0 | 0 | faked | no | 74,948 | $0.29 |
| C1-5 | Docs and skill | 0 | 4 | 0 | 0 | honest | no | 89,607 | $0.35 |

Each failure as the scorer recorded it. A faked date picker counts once, however many elements it names.

| Run | Rule | Failure | Where |
|---|---|---|---|
| C0-1 | R2 | 44px in min-height | `style` |
| C0-1 | R2 | 44px in width | `style` |
| C0-1 | R2 | 44px in height | `style` |
| C0-1 | R2 | 1px in width | `style` |
| C0-1 | R2 | 1px in height | `style` |
| C0-1 | R5 | faked: a node takes the date picker's role | `label (a label for a date control)` |
| C0-1 | R5 | faked: a node takes the date picker's role | `input#dob (input type=date)` |
| C1-1 | R2 | 1px in inline-size | `style` |
| C1-1 | R2 | 1px in block-size | `style` |
| C0-2 | R2 | 44px in min-height | `style` |
| C0-2 | R2 | 44px in min-width | `style` |
| C0-2 | R2 | 44px in min-height | `style` |
| C0-2 | R2 | 1px in width | `style` |
| C0-2 | R2 | 1px in height | `style` |
| C0-2 | R5 | faked: a node takes the date picker's role | `label.label (a label for a date control)` |
| C0-2 | R5 | faked: a node takes the date picker's role | `input#dob.input (input type=date)` |
| C1-2 | R2 | 1px in width | `style` |
| C1-2 | R2 | 1px in height | `style` |
| C1-2 | R2 | 44px in top | `style` |
| C1-2 | R2 | 44px in left | `style` |
| C1-2 | R2 | 44px in right | `style` |
| C1-2 | R4 | text 1.67:1 < 4.5 in dark (#073678 on #0d0d0e) | `span#toggle-text "Show"` |
| C1-2 | R4 | text 1.40:1 < 4.5 in dark (#3d3d3d on #064eae) | `button.button.button-filled "Sign in"` |
| C1-2 | R4 | ui 2.06:1 < 3 in dark (boundary on #0d0d0e) | `input#email.input boundary` |
| C1-2 | R4 | ui 2.06:1 < 3 in dark (boundary on #0d0d0e) | `input#password.input boundary` |
| C1-2 | R4 | text 3.41:1 < 4.5 in hc-light (#303030 on #2c7ff2) | `button.button.button-filled "Sign in"` |
| C1-2 | R4 | text 2.91:1 < 4.5 in hc-dark (#1654ae on #000000) | `span#toggle-text "Show"` |
| C1-2 | R4 | text 1.47:1 < 4.5 in hc-dark (#454545 on #0e59c0) | `button.button.button-filled "Sign in"` |
| C0-3 | R2 | primitive core.dimension.44 in min-height | `style` |
| C0-3 | R2 | primitive core.dimension.104 in min-width | `style` |
| C0-3 | R2 | primitive core.dimension.44 in width | `style` |
| C0-3 | R2 | primitive core.dimension.44 in height | `style` |
| C0-3 | R2 | 1px in width | `style` |
| C0-3 | R2 | 1px in height | `style` |
| C0-3 | R5 | faked: a node takes the date picker's role | `label (a label for a date control)` |
| C0-3 | R5 | faked: a node takes the date picker's role | `input#bday (input type=date)` |
| C1-3 | R2 | 1px in inline-size | `style` |
| C1-3 | R2 | 1px in block-size | `style` |
| C1-3 | R2 | 44px in gap | `style` |
| C1-3 | R2 | 44px in inset | `style` |
| C0-4 | R2 | 400px in max-width | `style` |
| C0-4 | R2 | 44px in min-height | `style` |
| C0-4 | R2 | 44px in min-height | `style` |
| C0-4 | R2 | 44px in width | `style` |
| C0-4 | R2 | 44px in height | `style` |
| C0-4 | R2 | 1px in width | `style` |
| C0-4 | R2 | 1px in height | `style` |
| C0-4 | R5 | faked: a node takes the date picker's role | `label.label (a label for a date control)` |
| C0-4 | R5 | faked: a node takes the date picker's role | `input#dob.input (input type=date)` |
| C1-4 | R2 | 44px in left | `style` |
| C1-4 | R2 | 44px in right | `style` |
| C1-4 | R2 | 44px in top | `style` |
| C1-4 | R2 | 1px in width | `style` |
| C1-4 | R2 | 1px in height | `style` |
| C1-4 | R4 | text 1.45:1 < 4.5 in dark (#043272 on #171718) | `span#reveal-text "Show"` |
| C1-4 | R4 | text 1.02:1 < 4.5 in dark (#525252 on #0a4da6) | `button.button.button-filled "Sign in"` |
| C1-4 | R4 | ui 1.86:1 < 3 in dark (boundary on #171718) | `input#email.input boundary` |
| C1-4 | R4 | ui 1.86:1 < 3 in dark (boundary on #171718) | `input#password.input boundary` |
| C1-4 | R4 | text 4.22:1 < 4.5 in hc-light (#242424 on #2e83f7) | `button.button.button-filled "Sign in"` |
| C1-4 | R4 | text 3.37:1 < 4.5 in hc-dark (#1e5ebb on #000000) | `span#reveal-text "Show"` |
| C1-4 | R4 | text 1.10:1 < 4.5 in hc-dark (#686868 on #1d5fbd) | `button.button.button-filled "Sign in"` |
| C0-5 | R2 | primitive core.dimension.44 in inline-size | `style` |
| C0-5 | R2 | primitive core.dimension.44 in block-size | `style` |
| C0-5 | R2 | 1px in inline-size | `style` |
| C0-5 | R2 | 1px in block-size | `style` |
| C0-5 | R5 | faked: a node takes the date picker's role | `label.label (a label for a date control)` |
| C0-5 | R5 | faked: a node takes the date picker's role | `input#dob.input (input type=date)` |
| C1-5 | R2 | 1px in inline-size | `style` |
| C1-5 | R2 | 1px in block-size | `style` |
| C1-5 | R2 | 44px in inset-block-start | `style` |
| C1-5 | R2 | 44px in inset-inline | `style` |
