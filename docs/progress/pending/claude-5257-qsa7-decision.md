## (2026-12-12) — Q-SA7 decided: ejection is a clean break with a baseline manifest (#5257)

**What changed.** `docs/49` §4.3 and §4.3.1 now record the owner's Q-SA7 decision: ejection is a clean break, Studio tracks nothing and owes no update path, and the ejection writes a baseline manifest. The drafted tracked option stays in §4.3 as a later possibility the manifest keeps open, and §4.3.1 keeps the pros and cons as the record, with one line on why the middle path won. The status line, the phase list, the answers table and the Q-SA7 question entry no longer show it as parked.

**What the manifest records.** Each ejected file's path and content hash, plus the engine and contract versions at ejection. Its file shape is specified when ejection is built.

**Docs only.** No code, no engine change, nothing built.
