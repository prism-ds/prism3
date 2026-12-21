## (2026-12-21) — Dark's own type stays out of Figma's `core` (#5642, Q3 A)

**What changed.** A brand whose Dark has its own family, weight or italic default no longer adds a `dark` mode to `core`. Figma uses Light's type in Dark, and Apply Theme's run log says so in one line (DRAFT wording): "Dark uses Light's type in Figma. Code keeps Dark's own type."

**Why / what a diff cannot show.**
- The mode only half worked: switching a frame to Dark moved `color`, not `core`, so the type stayed Light's anyway.
- **Code is unchanged, proven two ways.** The token files, metadata, overlays and shipped CSS of seven brands (three examples, each also with a Dark weight, and one with all three type levers) are byte-identical to `main`'s, and `test.ts` #5642(b) holds the overlay and the CSS to literals.
- No committed brand reaches this, so `regen` moves nothing.
- A weight only Dark uses keeps its hidden `core/font/weight/<n>` variable, because the token files have it too.
- **Unchanged on purpose:** a plain custom mode with its own type still gets a `core` mode (Q1 waits for docs/47 phase 3). The older tests that read `dark` as their example of a font mode now read a custom mode.
- **A file that already has the `dark` mode keeps it**, with its old type, until Clean up removes it. The run log naming every such mode is Q4's PR.
