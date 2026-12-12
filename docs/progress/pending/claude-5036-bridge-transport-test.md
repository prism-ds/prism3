## (2026-12-12) — The bridge carries a run-code body of any size and escape unchanged: held by a test (#5167, part)

**What changed.** A test, no product change. `apps/plugin/test-agent-bridge.ts` (`transport/premise`, `transport/byte-identical`) sends `run-code` through the real server and the real relay into the real `main.ts` with a body of 86,054 characters (past the 40 KB at which #5167's paste was cut off) built from literal backslash-u text (`é`, `😀`, `\\n`) and checks the plugin read the same string back, by length and an FNV-1a hash worked out in the test from the text typed.

**What it settles.** #5167 reports two faults on the Mac bridge: `\uXXXX` rewritten in pasted code, and scripts from 40 KB up cut off, with the checksum guard refusing both truncated sends. The test shows neither happens in the bridge: it forwards `args.code` whole (its stdio and WebSocket ceilings are 64 MB, `MAX_MESSAGE`). Both faults are in the caller's tool-call layer, above the bridge, which is why the issue's workaround (base64 with a checksum, run through an async Function) worked.

**Mutation, after a `wip:` commit and restored with `git reset --hard`.** Cutting `args.code` to 40,000 characters in `prepareRun` fails `transport/byte-identical` by name.

**Left open: what the issue asks for is new surface, and is the owner's to shape.** A file-backed way to deliver a script (a new `figma_run` argument that reads a file the bridge is allowed to read), and the base64-and-checksum envelope as the default transport (a new argument pair, with the plugin or the bridge unwrapping it), are protocol changes, with new tool-description text and a new file-read boundary. The options are on #5167. This PR does not close it.
