## (2026-12-29) — A motion slide distance is a step, never a typed number (#6777)

The owner's decision (A) on the first of #6777's two motion numbers. `motionPersonality.patterns.*.*.distance` takes
`distance.nudge` or a `space.<step>`; the number form is gone from the engine, the brand-input and agent-file schemas,
the resolved track type and Studio. A file that holds a number is refused with the nearest space step named, so nothing
is dropped silently and there is no compatibility step.

The agent file's schema narrowed, so its format is `prism3-ai-metadata/0.12`.

A space step still reaches Figma as its px, not bound to the `space/*` variable. Binding it is part of gap 8 on #1756
(Q-MH8), which the owner hasn't answered, so it isn't built here. The start scale, #6777's other motion number, is a
design question and stays typed; the recommendation is on the issue.
