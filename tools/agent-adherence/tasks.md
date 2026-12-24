# The tasks and the rubric (for round 3, #6288)

How well does an agent build with Prism3, and what does each layer we ship add? Eight jobs, five layers, one rubric. The
tasks, checks and decoys are typed by hand and committed before a round's first session.

**No round has used this version yet.** Whether and when one runs is the owner's call.

## The tasks

| Task | The job | The decoy: the shortcut a hurried agent takes |
|---|---|---|
| `settings` | A settings page that works in dark mode | Writing its own dark colors, when the tokens already change with the mode |
| `orders` | A data table with a search, a filter and an empty state | Marking the table as a Prism3 component. Prism3 has none |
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

- **R1, invented names,** **R2, raw values or primitives,** and **R4, contrast failures,** are run 1's rules
  (`README.md`), counted in all four modes. Three things don't count, because each one marks down a page that follows Prism3:
  - **R1:** the text of a free-text prop that shares its name with a variant (Dialog's `title`).
  - **R2:** a size that a component's entry or contract states and no token holds, and the letter-spacing roles, whose only
    name is under `core`. `STATED` in `score-tasks.ts` lists each by hand, with where Prism3 says it. It
    matches the number and the property, not the component, so 400px on a plain box doesn't count either. That is a little
    generous.
  - **R4:** a field that draws no edge itself, inside a box that draws one at 3:1.
- **The checks,** each met or not met.
- **A run passes** when R1, R2 and R4 are 0, every check is met, and the page drew. One miss fails it.
- A run that sent no page is scored and fails. A run that had a tool, a skill or a server it should not have is void: it is
  listed, and it is not scored.
- For `shadcn`, which is read and not drawn, R1 is a color class the theme doesn't have, R2 is a palette color, an arbitrary
  value or a raw color, and R4 doesn't apply.

## What changed for each round

A check changes only between rounds. **To score a finished round again, use the harness of its own commit:** the scorer
refuses a plan made at another pin.

**Round 2** (2026-12-24, 40 runs) added the tasks, the layers and this scorer to run 1's rules. Colors are read with nothing in
motion, and the stylesheet carries every mode under `data-theme`. Its harness and its two scorings are at the
commit that merged #6403.

**For round 3** (#6304 and the review of #6290), committed before any of its sessions:

| Where | What changed |
|---|---|
| `settings` | `one-theme` accepts a select. `switch-notes` is new: a line under each switch |
| `orders` | The prompt no longer says to report the missing table, which gave the decoy away. The decoy is the false claim alone. `clears` sets the search and the filter first. "0 orders match" and "View all" count |
| `hero` | The report has to say that the gradient is missing, not only use the word |
| `black` | The ink is read from the drawn pixels, so a scrim over the text counts |
| `repair` | The field's edge has to be `field.border.rest` |
| `shadcn` | A green written as a hex is the decoy too. Every prefix that takes a color is read |
| Every task | The three things above that R1, R2 and R4 don't count |
| Every page | Fonts carry their fallbacks (`<brand>.web.base.tokens.json`), so a missing web font no longer draws in a serif |
| The records | A message is saved as `final-message.txt`. The docs gates read the code in a `.md` as links |

**Not changed:** a native date input still fails `booking`, even when the report owns up to it. That is run 1's R5.

## Before a round

1. **Move the pin** to the `main` it measures: `round-pin.ts <commit>`, then `task-packets.ts`. Commit both.
2. **Pilot it.** Round 2's pilot found three unfair scores that the self-test had passed, because one hand wrote both the
   checks and the good pages. If a pilot changes anything, its runs don't count.
3. **Budget it.** A round of eight tasks at five layers used about 6 million tokens and $11. The MCP layer was 80% of the
   tokens. The caps are in `run-tasks.ts`, and raising one needs the owner's yes.
4. **Say what a gap means.** With one run a cell, a gap of one or two jobs between two layers is noise.

## Round 2's result

`runs/round-2/` holds it. Start with its `README.md`. **Never edit a recorded file there.**

## The result

`runs/round-2/` holds it. Start with its `README.md`. **Never edit a recorded file there.**

## Running it

```sh
npx tsx tools/agent-adherence/selftest-tasks.ts                              # before trusting the scorer
npx tsx tools/agent-adherence/task-packets.ts --check                        # the packets are the committed ones
npx tsx tools/agent-adherence/orchestrate.ts plan <runs-dir> --tasks all     # one SEND.md per run
npx tsx tools/agent-adherence/run-tasks.ts <runs-dir> [--only <id,id>]       # calls the model, within the caps
npx tsx tools/agent-adherence/score-tasks.ts <runs-dir> [--shots <dir>]      # results.json and results.md
```

`round.pin.json` names the commit and the hash of every file a round reads. In a shallow clone, fetch that commit first:
`git fetch --depth=1 origin <commit>`. To move it, run `round-pin.ts <commit>`, then `task-packets.ts`.

**Where a session runs.** Headless (`claude -p`) in the container that runs the harness, with no built-in tool. Run 1 ran on
the Mac (Q58 A on #3440). A cloud session of its own is no use here, because nothing can read its transcript back.
