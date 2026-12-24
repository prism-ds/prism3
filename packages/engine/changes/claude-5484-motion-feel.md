---
engine: patch
---
**{{ENGINE_VERSION}}: the named feels of a brand's motion (Q-MO2 A, #5484).** `motion-editor.ts` exports `MOTION_FEELS`, three
named sets of inputs the engine already takes: calm, balanced and lively. Each sets the curve of the four easing roles, and
lively also puts `move` on the bouncy spring. `withFeel` applies one to a brand's motion and `feelOf` names the one it matches, or
null for a mix of its own. A set never touches the tempo, the curves, the tracks or a preset the brand set, and one that is the
default writes nothing. The `prism3-theme` skill lists the same three. No token name or value changes.
