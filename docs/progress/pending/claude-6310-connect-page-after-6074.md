## (2026-12-30) — The agent's setup page stops telling people to reopen Prism3 (#6310)

**What changed.** `docs/public/agent-connect.md` drops the "close Prism3 and open it again" step, and says again what an agent
does when `apply-theme` is refused over unsaved changes. **Why / what a diff cannot show.** #6654 put the reopen step in only
until #6074, which sends an open panel the agent's brand, and said what comes back after it. A plugin build from before #6074
would still need the old step.
