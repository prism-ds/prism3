## (2026-12-23) — Agent commands refuse an argument they don't take, and suggest the closest one (#6012)

**What changed.** A command sent with an argument it doesn't take is answered `bad-args` with that name, and nothing runs. The answer lists what the command takes and suggests the closest name. An argument sent beside `args` is refused the same way, by the plugin and by `figma_run`. Before, each was dropped and the command ran without it.

**What a diff cannot show.**

- **The table is typed against `AgentArgs`.** A new command or argument with no entry in `ARG_KEYS` fails typecheck, so the table can't fall behind the parser. The test reads the other way: the command reference's own types name every key, and each must be let through.
- **The bridge doesn't check inside `args`.** The connected plugin may be a newer build with arguments this bridge has never heard of. It checks only `figma_run`'s own keys, plus an argument sent beside `args`.
- **An unknown field of the envelope is still ignored,** unless it looks like one of the command's arguments. The mailbox added a field that way once, and an older plugin has to go on reading a newer script.
- **Two old names still pass on purpose:** `pixels` for `style-guide`, accepted and ignored (owner decision 20), and `titles` for `style-guide-select`, which keeps its own refusal (#5404). Clean up's `input` is taken and not read, as before.
- **Two values were unread and are now checked:** a `previewHash` that isn't text, and `update-components`' `choices` on a check of one set.
- The six older messages that listed a layer command's whole shape without naming the wrong key are gone. This check runs first.

No executor file moved, so there is no `EXECUTOR_REVISION` bump. Not tried in real Figma.
