## (2026-12-30) — Shape & depth shows the shadow a generated mode ships (#6474)

`inheritedShadow` treated `dark` and modes added from dark as dark, so HC dark showed the brand's tint amount while it
ships black. An added brand's two high contrast modes showed the main brand's numbers. A mode Prism3 generates holds no
settings, so it now shows `shadowByMode` for that mode. Only the number on screen changes.

The expected side of each new check is the engine's own shadow for the mode. A check that only named `hc-dark` would
have missed the added brand's modes, which is why they are covered with two brands whose amounts differ.

A black generated mode ships no tint hue, and the page reads none as "the grays have no hue", so the brand's hue shows there,
as in Dark. Found in review.
