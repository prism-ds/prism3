## (2026-12-23) — The desktop bridge and the MCP server answer any message and stay up

**What changed.** The bridge (`tools/figma-bridge/server.ts`) reads any message that isn't an object as an empty one: refused before pairing, logged after. It handles a socket error from the first line of the upgrade, stops reading after a protocol error and drops the socket within 2 seconds, and takes messages of up to 16 KB until a connection has paired (64 MB after, as before). The engine's MCP server answers JSON that isn't an object with -32600.

**Why / what a diff cannot show.**
- **The 16 KB covers a real hello.** A `hello` carries the link state, about 1 KB with 34 command names, and the ids of results the panel kept, 64 characters each at most. It is checked on the length a frame declares, so nothing over it is held.
- **A paired connection is still heard after the bridge closes it.** A plugin replaced by a newer window can have a result on the way, and that result was accepted before. An unpaired one is heard no further.
- **`allowHalfOpen` in `dropped/after-error` matters.** Node's client socket ends its own side when the server does, so without it the drop passes with the timer removed.
