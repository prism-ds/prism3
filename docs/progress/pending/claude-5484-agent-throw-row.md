## (2026-12-30) — An agent's write that throws leaves a failed row in History (#5484, Q-MS37a)

**What changed.** When an agent's write stopped on an error nobody caught, History kept no sign of it, and only the agent was told why. It now leaves a failed run, tagged Agent, with the error as its line, in the panel and in the log the `activity` command reads.

**Why / what a diff cannot show.**
- **It is Layer edits' own way,** approved on 2026-12-14: "<Operation> did not finish", and "write failed: …" under it. Report a problem already cuts that line to the error's class.
- **One run, one row.** A command that gave its verdict and then threw keeps that verdict. A check that threw wrote nothing, so it leaves none. The agent's own result doesn't change.
- **Clean up usage and Updates off have no row in History at all,** failed or not, so they get none here.
- **The red toast (#6959) sends the person there.** It said "History says why." only for a run that gave a verdict; it says so for one that threw as well, Layer edits' included, and has Restore when minimized. A refused run and Clean up usage still leave no row, so theirs claim none.
