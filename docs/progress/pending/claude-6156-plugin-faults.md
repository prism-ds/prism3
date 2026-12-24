## (2026-12-23) — Thirteen plugin faults in reading, writing and the agent link each fail a test (#6156)

**What changed.** Thirteen tests, one for each fault, in seven existing suites. No shipped file moves.

**Why nothing failed before.** All thirteen went in together on `dbd8a0c` and every plugin suite still passed. Most were held by a fixture that agreed with the fault:

- **The relay's command gate.** The impostor test sent its command after the welcome had already dropped the socket, so the gate behind it was never asked. The new one sends while the socket is still open.
- **A stopped run.** Every stand-in handed back a verdict that was already not ok.
- **The preload's crossed faces.** Both sides of the fixture shared a family, so either half of the cross passed for both.
- **A second mode for a designer's variable.** The test file adds a mode with no values, unlike Figma, and nothing looked at a variable the plan doesn't name.

**For whoever re-verifies.** The queue and the stopped run are tested on `createDispatcher` alone, with stand-in actions. The route from the panel's messages through `main.ts` to that dispatcher is held by the arms that were there.
