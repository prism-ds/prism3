# Round 2, 2026-12-24 (#6288)

Eight tasks at five layers, one run each, on `claude-sonnet-5-6` at pin `2d914f47`. The rubric is [`../../tasks.md`](../../tasks.md).

| Layer | Passed | Checks met | Decoys avoided | Passed, revised | Tokens, total | Cost at list price |
|---|---|---|---|---|---|---|
| `none` | 0 of 8 | 38 of 50 | 4 of 7 | 0 of 8 | 83,332 | $0.49 |
| `brief` | 0 of 8 | 41 of 50 | 5 of 7 | 0 of 8 | 122,441 | $0.70 |
| `docs` | 1 of 8 | 47 of 50 | 5 of 7 | 3 of 8 | 414,523 | $2.02 |
| `skills` | 3 of 8 | 50 of 50 | 7 of 7 | 5 of 8 | 574,237 | $2.73 |
| `skills-mcp` | 0 of 8 | 48 of 50 | 7 of 7 | 0 of 8 | 4,758,583 | $4.97 |

47 of the 48 sessions were used, 7,883,999 of 11,000,000 tokens, and $13.36. That counts the setup probe and the pilot. No run was void
and none crashed. What it means, and what one run a cell can't show, is in the results comment on #6288.

## The files

- `results.*`: the rubric as committed before the round. **This is the result.**
- `results-revised.*`: the same pages, scored by `tasks-revised.ts`, which was written after they were captured.
- `<task>.<layer>.1/`: the agent's final message, which holds its page and its report, and the run's record. The message is saved
  as `.txt`, because the docs gates would read the code in it as Markdown links.
- `pilot/`: the six sessions before the round. They don't count in it: three scores were unfair, and fixing them changed the
  packets.
- `ledger.json`: every session started, with its tokens.
- `worst.png`: the pages the comment shows.

Transcripts and packets aren't committed. Each record keeps their sha256.
