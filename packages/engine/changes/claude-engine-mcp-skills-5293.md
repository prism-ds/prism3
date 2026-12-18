---
engine: minor
---
The engine's MCP server serves the shipped skills over MCP (#5293): `prism3-theme`, `prism3-build-ui`, `prism3-motion`, `prism3-rebind`, `prism3-build-screens`, `prism3-bridge` and `prism3-build-component`. It declares the `io.modelcontextprotocol/skills` extension and resources, answers `skills/list` and `skills/get`, and serves each skill file at `skill://<skill>/<path>` through `resources/read`, read from its committed folder under `skills/` when the server starts. The tools don't change. The agent reference lists the skills and the server's capabilities. No emitted artifact changes, and `CONTRACT_VERSION` is unchanged.
