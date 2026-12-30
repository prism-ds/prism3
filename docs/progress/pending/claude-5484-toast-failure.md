## (2026-12-30) — A failure said over the canvas takes Figma's red style (#5484, Q-MS8)

**What changed.** An agent's run that fails, and any run that fails while the panel is minimized, is said in Figma's own toast in its error style. Before, a failure looked like a success. Minimized, both have Restore.

**Why / what a diff cannot show.**
- **This changes #533's "recessive whatever the verdict"** (owner, Q-MS8 A, 2026-12-24). A finished, stopped or warned run keeps the neutral style.
- **Only a run that failed is a failure.** An agent's result is not `ok` when the run was stopped, or ended with a warning, too. The notice reads the whole result now, so those two stay neutral (found in review).
- **An agent's failure no longer carries its headline,** which can be the error's code or Figma's own words. The toast says where the reason is: History, or, minimized, Prism3 itself. A run that threw leaves no row in History, and Clean up usage never does, so their toasts claim no reason there, and have no Restore. The notice asks the list of verdicts History shows (`VERDICT_KINDS`). Whether these should leave a row is asked on the PR. The words are DRAFT.
- **The panel says that it failed** (`failed` on `run-ended`), since the main thread has only the line, and should not read the verdict out of the words.
