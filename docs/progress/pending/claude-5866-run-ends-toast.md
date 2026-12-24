## (2026-12-24) — A run that ends is said by a toast, and the Updates button only counts (#5866)

**What changed.** The toast half of the owner's answer A on Q5866.10. A run that finished, or that the person stopped, is said for six seconds at the foot of the window (`toast.ts`). A failure, and a run that left something to look at, keep the button's state until the message card on #5484 is final.

**Why / what a diff cannot show.**
- **The panel had no toast.** The request named an existing one. The only toast was Figma's own, so this one is new, built as the page drew it.
- **"Something to look at" had to become data.** A run that kept hand edits over changes, or changed what other files use, ends clean, and only its headline said so. The host now sends `look` with the update's answer.
- **A stop is told from a warning,** by the run itself for Update file, and by the host's "⚠ stopped" for the rest. A stopped run that also left something to look at says both: the toast, and "Stopped" on the button. No drawing covers that pair.
- **An agent's clean or stopped run gets no toast in the panel.** Figma's own already says it at every window size (#2368).
- **The toast waits on a pointer that moves, not one it appears under.** At 380 the pointer that pressed Update file rests where the toast comes up, and an "enter" held it there for good.
- **It is centered over the page, not the window,** so it stays clear of the left rail, which the owner asked of the message card the same day ("Messages, round three", #5484).
- A stop heard before anything is written (#6014) still heads its receipt "Stopped at the update", as a failure does. It was asked for, so the toast says it, and the button does not read "Failed".
- The page's drawing has a shadow. The panel allows none without the owner's word (T5), so it is left out.
- The button and Reset do move while the narrow panel is up, and for the second it stays after a run (#5823). That is the bar giving up the panel's width, as before. The toast moves neither.
- **On a page with a foot of its own, it stands just above that foot** (review of #6354, for the owner to look over). At 380 it lay on Start's two buttons and Export's Download. The chrome sets no measured value on a node, so the toast moves into the foot while it shows, and back if the page changes under it.
