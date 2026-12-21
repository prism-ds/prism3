## (2026-12-20) — Studio README: the switch row names tokens, not pixels

The stock-shadcn size table in `apps/studio/README.md` gave the Prism3 switch as a 64 × 32px track with a 24px
thumb. Every brand's `control.size.md.thumb` is 28px, so a reader following the README drew a different switch
from one following the tokens (#5421). The row now names `control.size.md.track` and `control.size.md.thumb` and
states no figure, so it can't drift when a density or a size rung moves a value (#5557 moves the thumb in some
sizes). The Prism3 side of the Button row still states `44px`, which `size.md.height` owns; it is outside this
fix and is reported on #5421. No gate is added.
