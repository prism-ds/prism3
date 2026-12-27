## (2026-12-25) — A link's hover and pressed go the same way (#5976)

**What changed.** `linkLadder` puts a link's three states on one side of rest where the ramp's end split hover from pressed (Q-BL2.6 A, the follow-up to #6202).

**Why / what a diff cannot show.** Over 960 made-up brands, 928 link sets split and now none do. Only those move: a link with room both ways keeps its spacing (#1486). The same fault in a high contrast label is #6264, a change of its own.

**Review fix.** The fallback took the first step on the side, which can be 0.4 ΔE from rest. It now takes the widest smallest gap over both sides. One side still has less room than two, so some hovers sit closer than before the change, but none that was 3 ΔE or more from rest is now under 3. Where the away side has only two steps, visited comes from the other side: three cramped steps there put hover at 0.6 on a lilac.

**For whoever re-verifies.** `linkStateRungs` turns the rule off for all three states, as an unset one is spaced from the set ones. No example brand moves.
