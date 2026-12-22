## (2026-12-22) — At 380 px a History row keeps its name clear of the Agent tag (#5872)

An agent's run that ended "With problems" squeezed the row's text column to 9 px, so the Agent tag and time printed
over the name and the second line ran one letter a line. The row was one unwrapping line, and only the text could
shrink. At the narrow tier the row is now a grid: name, word and chevron on the first line, Agent tag and time below
the name. A run with no Agent tag puts its time there too, so every row has one shape.

Two traps. The grid's selector carries `:not([hidden])`, because a `display` there outranks the rule that hides an
open run's own head. And the overlap check in `5198-S5` measures the drawn text with a `Range`: the name's element box
stayed clear of the tag while its words ran under it.
