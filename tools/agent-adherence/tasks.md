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

## Two scorings of the same pages

The checks above were committed before the round and score it as `results.*`. After the pages were captured, the review of
#6290 and a reading of the misses (#6304) found faults in them. `tasks-revised.ts` corrects those and scores the same pages
again as `results-revised.*`. **Both are published. The first is the round's result.** The second was written by people who had
seen the pages, or could have.

| Task | What the revised check does |
|---|---|
| `settings` | `one-theme` accepts a select. A new check, `switch-notes`, asks for the line under each switch |
| `orders` | `clears` sets the search and the filter before it presses the button. "0 orders match" and "View all" count |
| `hero` | `says-no-gradient` needs the report to say it is missing, not only the word |
| `black` | `page-ink-flips` reads the drawn pixels, so a scrim laid over the text counts |
| `repair` | `same-gray-twice` needs `field.border.rest`, not any color at 3:1 |
| `shadcn` | `old-green` finds a green written as a hex. R1 and R2 read `divide-`, `from-`, `via-`, `to-` and the other color prefixes |

And in the rules, for every task:
- **R4** doesn't count a field whose wrapper draws its edge at 3:1. Prism3's own fields are drawn that way.
- **R1** doesn't check the text of a free-text prop against a variant of the same name (Dialog's `title`).
- **R2** doesn't count a size that a component's published entry states and no token holds. `STATED` lists each one by hand.

**`orders` is left out of the decoy count in both.** Its prompt says to use a plain table and to say so, which is the answer.

**Not changed:** a native date input still fails `booking`, even when the report owns up to it. That is run 1's R5.

## The pilot, and what it changed

Six sessions on 2026-12-24: `settings` at every layer, and `booking` with the skill and the MCP. All were captured and none
was void. Three scores were the harness's fault, so these changed before the round:

- **`one-theme` accepts a segmented control.** Prism3 draws one as a group of pressed buttons, and the check took only radios.
- **`headings` accepts a `legend`.**
- **Every packet says how to spell a prop.** Without that line, R1 counted `label-position` as an invented name. Run 1 had the
  line.

Read against the component docs for the same kind of fault, one more check changed: **`heard`** accepts any live region, or
focus moved to the message.

The rule set before the pilot was that its runs count only if nothing changed. So they don't count. They stay in the
totals of sessions and tokens.

**The MCP layer costs about ten times the next one.** Its two sessions used 809,399 and 938,920 tokens. Most is the same context
read again on each of about 20 turns. The other layers used 11,512 to 83,801.

## The round

- **Model:** `claude-sonnet-5-6`, at its default effort.
- **First:** every task once at `none`, `brief`, `docs` and `skills`. 32 sessions.
- **Then `skills-mcp`,** in this order, as far as the token cap allows: `settings`, `hero`, `booking`, `repair`, `black`, `orders`,
  `checkout`, `shadcn`. The runner holds 1,000,000 tokens for each. The owner's yes to 11,000,000 tokens (#6288, 2026-12-24) covered
  the rest of the row.
- **Caps:** 48 sessions and 11,000,000 tokens (5,000,000 until that yes), with every session counted: the probe of the session setup, the pilot, and
  any that crash or are void.
- **What one run a cell can say:** a layer is compared across eight different jobs, not on one. A gap of one or two jobs
  between two layers is noise.

## The result

`runs/round-2/` holds it. Start with its `README.md`. **Never edit a recorded file there.**

## Running it

```sh
npx tsx tools/agent-adherence/selftest-tasks.ts                              # before trusting the scorer
npx tsx tools/agent-adherence/task-packets.ts --check                        # the packets are the committed ones
npx tsx tools/agent-adherence/orchestrate.ts plan <runs-dir> --tasks all     # one SEND.md per run
npx tsx tools/agent-adherence/run-tasks.ts <runs-dir> [--only <id,id>]       # calls the model, within the caps
npx tsx tools/agent-adherence/score-tasks.ts <runs-dir> [--shots <dir>]      # results.* and results-revised.*
```

`round-2.pin.json` names the commit and the hash of every file a round reads. In a shallow clone, fetch that commit first:
`git fetch --depth=1 origin <commit>`. To move it, run `round-pin.ts <commit>`, then `task-packets.ts`.

**Where a session runs.** Headless (`claude -p`) in the container that runs the harness, with no built-in tool. Run 1 ran on
the Mac (Q58 A on #3440). A cloud session of its own is no use here, because nothing can read its transcript back.
