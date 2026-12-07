---
engine: minor
---
The Figma bridge now asks the person before an `update-components` or `update-file` confirm brings variants with no as-built record to the plan or marks variants deprecated, not only before one that overwrites hand edits (#4688, the owner's Q-A1 A on #4683). The question names each set and how many variants, from the check this bridge ran, with each set's `noBaseline` choice resolved as the plugin resolves it. A confirm that also overwrites hand edits gets one question, with the approved overwrite lines first. A check the bridge can't read is said, not guessed. The same sessions are asked, and a decline, a cancel, a failed question or a timeout writes nothing. The `commands.json` elicitation sentence names both writes.
