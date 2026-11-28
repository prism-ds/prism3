---
engine: minor
---
The Figma bridge now asks the person before a `prune` confirm, the way it asks before an `update-components` overwrite (#4646, the owner's Q1 A on #4677): one form elicitation naming how many styles, modes, variables, collections and canvas labels or backdrops the preview found, and nothing is sent unless they accept. A `figma_run` cancelled while its question is open now withdraws the question, so a late accept writes nothing, and `--elicit-timeout-ms` sets how long a question waits (#4678). The `commands.json` elicitation sentence names prune.
