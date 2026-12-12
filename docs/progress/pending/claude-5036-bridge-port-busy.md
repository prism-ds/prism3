## (2026-12-12) — A second bridge on a held port answers MCP, and `figma_status` says the port is held (#3296)

**What changed.** `tools/figma-bridge/server.ts` no longer exits when its port is already bound (`EADDRINUSE`). It prints one line on stderr, answers `initialize`, and goes on serving MCP with no socket. `figma_status` carries `portHeld: { port, note }`, a `null` `pairingCode` (no plugin can connect to this server, so a code would only mislead), and `figma_run` answers `no plugin can connect to this bridge: <note>`. Any other failure to listen still exits 1. The bridge that holds the port is unchanged, and reports no `portHeld`.

**Cause, confirmed.** The report's guess was right. `claude mcp list` starts its own copy of the server beside a live session's. The copy's `listen` failed with `EADDRINUSE` and `process.exit(1)` ran before `server.connect`, so the health check never got an `initialize` answer and read "CONNECTION_CLOSED". With the new test run against the old exit (`if (true)` in the `EADDRINUSE` test), `port-held/alive` reads `exit 1` with the `EADDRINUSE` line.

**How it is held.** `apps/plugin/test-agent-bridge.ts` starts a real second server on the port the test's first holds: `port-held/alive`, `/initialize`, `/status`, `/run`, `/holder` (the first reports no `portHeld`) and `/close` (stdin closed, exit 0). Mutations after a `wip:` commit, restored with `git reset --hard`: treating every listen failure as fatal fails `port-held/alive`, `port-held/initialize` and `port-held/status`; issuing the pairing code while the port is held fails `port-held/status`.

**DRAFT strings, for the owner.** The note (`portHeldNote`), the stderr line, and the `figma_run` error. All three are agent-facing text and are marked DRAFT in the source. The README gains a short paragraph.

**Not done.** The second server does not retry the port when the first session ends. It stays a read-only answerer until restarted. That would be a design call (two servers racing for the plugin).
