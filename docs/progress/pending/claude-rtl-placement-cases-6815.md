## (2026-12-28) — Three cases left in where a right-to-left set lands (#6815)

{{ENGINE_VERSION}}. From the review of #6810:

- **A build and a set below its component.** `blockersAt` left it out on the promise that something moves it, which only an update does. A build now passes `rtlStays`, so every right-to-left set in the panel's place keeps the panel out.
- **The left edge.** It was the leftmost component of any kind on the page. It now counts the component's own set, what shares its row, and what Prism3 built.
- **An update's make-room.** `settleRtl` moved the whole block. It now moves each set, with its labels, only where something lies over it; the header goes with the topmost set.

Trap: a set that moves has to clear the rest of the block too, but lying near another block node must not be what makes it move, since the header sits over its own set.
