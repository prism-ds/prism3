## (2026-12-24) — An agent's brand opens by itself from Start, and Start waits while the agent works (Q-ST1 A, Q-ST2 A, #6310)

**What changed.** When an agent writes a brand while Start shows, the panel opens it on Theme and the strip says so. If
something was typed or picked on Start, the person stays there and the strip has one button, Open it. Theme and the other
areas open that brand too, so nobody has to reopen the plugin. While an agent's command sets up the file, Start says so and
its choices wait.

**What a diff cannot show.** Start's wait has no ending of its own to miss: it is read off `host.agentWrite`, which the
host clears in one message however the command ends (`agent-dispatch.ts`, a `finally`). Only the five commands in `SETS_UP`
(`main.ts`) hold Start; a layer edit doesn't. The held buttons take `aria-disabled` and stay focusable, so focus isn't lost
when an agent starts.

**Two reasons a brand is held, one strip.** #6009 holds a brand that lands on an unsaved edit, and #6310 one that lands on
work on Start. `heldForStart` tells them apart, because only the second says "Open it" and lets the rail through.

**Not covered.** Between two commands of one agent, Start's choices come back until the next command starts.
