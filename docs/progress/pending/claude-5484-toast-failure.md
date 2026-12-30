## (2026-12-30) — A failure said over the canvas takes Figma's red style (#5484, Q-MS8)

**What changed.** An agent's run that fails, and any run that fails while the panel is minimized, is said in Figma's own toast in its error style. Before, a failure looked like a success. Minimized, both have Restore.

**Why / what a diff cannot show.**
- **This changes #533's "recessive whatever the verdict"** (owner, Q-MS8 A, 2026-12-24). A finished, stopped or warned run keeps the neutral style.
- **An agent's failure no longer carries the error's text.** It could be Figma's own exception, cut to one line. The toast says where the reason is: History, or, minimized, Prism3 itself. The words are DRAFT.
- **The panel says that it failed** (`failed` on `run-ended`), since the main thread has only the line, and should not read the verdict out of the words.
