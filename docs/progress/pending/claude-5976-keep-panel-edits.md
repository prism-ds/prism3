## (2026-12-23) — Closing the plugin keeps work that isn't in the file, and the next open offers it (Q5976.4.5)

**What was wrong.** Closing the plugin dropped every theme edit Update file had not written, a pasted design.md and a file
review's choices, with no word. Figma's close event can't wait, ask or cancel, so nothing can be saved then.

**What it does.** The panel sends its unsaved work to the main thread as the person works, at most every 300 ms, and
`apps/plugin/src/kept-edits.ts` keeps it in `figma.clientStorage`: per person, per computer, nothing in the file. The next
open offers it in the strip, with **Bring back** and **Discard**. Nothing is applied by itself. Bring back leaves the file's
theme on Undo load, and Discard has its own Undo.

**One entry a session.** The first version kept one list per file, and every window wrote the whole of it: two windows, or two
files both named "Untitled", erased each other's work, and one failed read was followed by an empty write over what was there.
Each opening now writes under a key of its own. Another session's entry changes only when its offer is answered.
A key names a window, not a moment: work brought back remembers the time it was read as well, since the window it came from
can still be open and saving.

**Bring back is not an answer.** Kept work goes when it is discarded, when Update file has written it, or when the file it was
surely made in already holds it. Until then Undo load, another load or closing the plugin finds it again.

**Which file.** Figma gives a public plugin no file id. Prism3's own (`prism3:file-id`) is only made in a session that has
written to the file (#4720), and a duplicate carries it. So work found under a file name, or made in a file of another name,
is offered with that said, its second button is **Not now**, and it is never deleted from there.

**Limits.** 30 days from the last edit, and 1 MB a session. Over that the review's scan goes first. Storage that is full or
refused is said in the strip while there is work to lose. An entry in a form this build doesn't know is left alone.

**The trap.** The panel sends nothing until it has heard both the kept work and the file's brand, and an offer is let go only
once this session's own work has been written.
