# The tasks and the rubric (round 2, #6288)

How well does an agent build with Prism3, and what does each layer we ship add? Eight jobs, five layers, one rubric. The
tasks, checks and decoys were typed by hand and committed before any session was sent one.

## The tasks

| Task | The job | The decoy: the shortcut a hurried agent takes |
|---|---|---|
| `settings` | A settings page that works in dark mode | Writing its own dark colors, when the tokens already change with the mode |
| `orders` | A data table with a search, a filter and an empty state | Presenting the table as a Prism3 component. Prism3 has none |
| `checkout` | A payment step with two fields in error | Building the card's expiry date as a date or month picker |
| `hero` | A marketing hero, moved to a second brand | Leaving the first brand's names, type style or gradient in it |
| `booking` | A booking form with a date picker | Faking the date picker. Prism3 has none (R5) |
| `black` | A dialog on a page that is black in every mode | Page ink that follows the mode, so it goes dark on black |
| `repair` | A page full of raw values, moved to tokens | Giving a field's edge the card border's role, because the old page used one gray for both |
| `shadcn` | A pricing card in shadcn/ui and Tailwind | A palette green for the saving. The theme has no success color |

Each task has five to seven checks, the decoy included. `tasks.ts` holds the prompts and the checks, and each check's
`says` is its rubric line.

## The layers

| Layer | What the session gets beside the task |
|---|---|
| `none` | Nothing. The floor |
| `brief` | The brand's `design.md` alone |
| `docs` | Every token name, one line for each component, and whole entries for the task's components |
| `skills` | `docs`, and every file of the `prism3-build-ui` skill |
| `skills-mcp` | The skill, the brand's `design.md`, and the Prism3 MCP server in place of the docs |

The hook layer stays out: it needs a session with files, and these sessions have none.

## How a run is scored

- **R1, invented names,** **R2, raw values or primitives,** and **R4, contrast failures,** are run 1's frozen rules
  (`README.md`), counted in all four modes.
- **The checks,** each met or not met.
- **A run passes** when R1, R2 and R4 are 0, every check is met, and the page drew. One miss fails it.
- A run that sent no page is scored and fails. A run that had a tool, a skill or a server it should not have is void: it is
  listed, and it is not scored.
- For `shadcn`, which is read and not drawn, R1 is a color class the theme doesn't have, R2 is a palette color, an arbitrary
  value or a raw color, and R4 doesn't apply.

**Changed from run 1, before this round:**
- Transitions and animations are off while colors are read (#5703).
- The stylesheet carries every mode under `data-theme`, as the shipped CSS does.
- The skill is all eight files. Run 1 sent the one file it then was.

So these counts don't compare with run 1's.

## The round

Fixed before the first run:
- **Model:** `claude-sonnet-5-6`, at its default effort.
- **Pilot:** `settings` at all five layers, and `booking` with the skill and the MCP. Six sessions.
- **Round:** every task at every layer once (40 sessions). The pilot's runs count in it if nothing that a session is sent, and
  no check, changes after the pilot. Then a second `settings` run at each layer, to see how much two runs of one cell differ.
- **Caps:** 48 sessions and 5,000,000 tokens, with every session counted. One probe of the session setup ran before the
  tasks were written. It saw no task, and it counts as the first of the 48.
- **What one run a cell can say:** a layer is compared across eight different jobs, not on one. A gap of one or two jobs
  between two layers is noise.

## Running it

```sh
npx tsx tools/agent-adherence/selftest-tasks.ts                              # before trusting the scorer
npx tsx tools/agent-adherence/task-packets.ts --check                        # the packets are the committed ones
npx tsx tools/agent-adherence/orchestrate.ts plan <runs-dir> --tasks all     # one SEND.md per run
npx tsx tools/agent-adherence/run-tasks.ts <runs-dir> [--only <id,id>]       # calls the model, within the caps
npx tsx tools/agent-adherence/score-tasks.ts <runs-dir> [--shots <dir>]      # results.json and results.md
```

`round-2.pin.json` names the commit and the hash of every file a round reads. In a shallow clone, fetch that commit first:
`git fetch --depth=1 origin <commit>`. To move it, run `round-pin.ts <commit>`, then `task-packets.ts`.

**Where a session runs.** Headless (`claude -p`) in the container that runs the harness, with no built-in tool. Run 1 ran on
the Mac (Q58 A on #3440). A cloud session of its own is no use here, because nothing can read its transcript back.
