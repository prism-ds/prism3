## (2026-12-24) — A run's spinner keeps turning through its progress messages (#6313)

**What changed.** The ring beside a running row in Updates, in the Queue and in History, goes on from where it was at each repaint. `keepSpins` (`dom.ts`) wraps the drawer's repaint.

**Why / what a diff cannot show.**
- The issue's guess held: a progress message rebuilds the drawer, and an element put into a page starts its CSS animations over. Keeping the element is not enough. History's rows were already one element, moved into each new drawer, and restarted too. So the start of the turn is carried over as well, on the page's clock.
- A row's ring is found again by the row's own key, so the next row's ring is a new one.
- **Where a ring is drawn while a run goes:** the running row in the Queue, and the run's row in History, a person's or an agent's. The Updates button, the run's card, the agent's card and the rail draw none (#5866).
- The earlier check read only whether the ring was drawn after a message, and the chrome suite stills motion unless a section asks for it. Section 6313 asks for it.
- The Style guides page can draw a ring too, in a run list that Documentation has not opened since #2909. Left alone.
